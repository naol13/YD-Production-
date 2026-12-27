import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { ValidatedBookingRequest } from "./booking-schema";
import { generateBookingReference } from "./reference";

export interface StoredBookingRecord {
  id: string;
  reference_number: string;
  customer_name: string;
  phone_number: string;
  event_type: string;
  requested_services: string[];
  event_date: string;
  event_location: string;
  message: string | null;
  status: "NEW";
  client_request_id: string | null;
  created_at: string;
}

export interface BookingReceipt {
  reference_number: string;
  status: "NEW";
  created_at: string;
  duplicate?: boolean;
}

export class StorageConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageConfigurationError";
  }
}

export class StoragePersistenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StoragePersistenceError";
  }
}

let localWriteQueue: Promise<unknown> = Promise.resolve();

function resolveLocalFilePath(): string {
  return process.env.BOOKING_DATA_FILE || path.join(process.cwd(), ".data", "bookings.json");
}

function getStorageBackend(): "supabase" | "local" | "unconfigured" {
  const explicitMode = process.env.BOOKING_STORAGE_MODE?.trim().toLowerCase();
  const hasSupabase = Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());

  if (explicitMode === "supabase") {
    return hasSupabase ? "supabase" : "unconfigured";
  }
  if (hasSupabase) {
    return "supabase";
  }
  if (explicitMode === "local") {
    return "local";
  }
  return "unconfigured";
}

async function saveToSupabase(input: ValidatedBookingRequest): Promise<BookingReceipt> {
  const url = process.env.SUPABASE_URL!.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();

  const supabase = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const clientRequestId = input.client_request_id?.trim() || null;

  // Idempotency check for rapid duplicate clicks/retries (FR-19)
  if (clientRequestId) {
    const { data: existing, error: lookupError } = await supabase
      .from("booking_requests")
      .select("reference_number, status, created_at")
      .eq("client_request_id", clientRequestId)
      .maybeSingle();

    if (lookupError) {
      throw new StoragePersistenceError("Unable to verify booking request state.");
    }

    if (existing) {
      return {
        reference_number: existing.reference_number,
        status: existing.status,
        created_at: existing.created_at,
        duplicate: true,
      };
    }
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const referenceNumber = generateBookingReference();
    const { data, error } = await supabase
      .from("booking_requests")
      .insert({
        reference_number: referenceNumber,
        customer_name: input.customer_name,
        phone_number: input.phone_number,
        event_type: input.event_type,
        requested_services: input.requested_services,
        event_date: input.event_date,
        event_location: input.event_location,
        message: input.message ? input.message : null,
        status: "NEW",
        client_request_id: clientRequestId,
      })
      .select("reference_number, status, created_at")
      .single();

    if (!error && data) {
      return {
        reference_number: data.reference_number,
        status: data.status,
        created_at: data.created_at,
      };
    }

    // PostgreSQL unique violation code 23505
    if (error?.code === "23505") {
      if (clientRequestId) {
        const { data: raced } = await supabase
          .from("booking_requests")
          .select("reference_number, status, created_at")
          .eq("client_request_id", clientRequestId)
          .maybeSingle();
        if (raced) {
          return {
            reference_number: raced.reference_number,
            status: raced.status,
            created_at: raced.created_at,
            duplicate: true,
          };
        }
      }
      continue;
    }

    throw new StoragePersistenceError("Unable to save booking request to database.");
  }

  throw new StoragePersistenceError("Could not allocate a unique reference number. Please try again.");
}

async function readLocalRecords(filePath: string): Promise<StoredBookingRecord[]> {
  try {
    const raw = await readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredBookingRecord[]) : [];
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") return [];
    throw new StoragePersistenceError("Unable to read booking storage.");
  }
}

function saveToLocalFile(input: ValidatedBookingRequest): Promise<BookingReceipt> {
  const run = async (): Promise<BookingReceipt> => {
    const filePath = resolveLocalFilePath();
    await mkdir(path.dirname(filePath), { recursive: true });
    const records = await readLocalRecords(filePath);

    const clientRequestId = input.client_request_id?.trim() || null;
    if (clientRequestId) {
      const existing = records.find((r) => r.client_request_id === clientRequestId);
      if (existing) {
        return {
          reference_number: existing.reference_number,
          status: existing.status,
          created_at: existing.created_at,
          duplicate: true,
        };
      }
    }

    const existingRefs = new Set(records.map((r) => r.reference_number));
    let referenceNumber = generateBookingReference();
    let retries = 0;
    while (existingRefs.has(referenceNumber) && retries < 5) {
      referenceNumber = generateBookingReference();
      retries += 1;
    }

    const newRecord: StoredBookingRecord = {
      id: randomUUID(),
      reference_number: referenceNumber,
      customer_name: input.customer_name,
      phone_number: input.phone_number,
      event_type: input.event_type,
      requested_services: input.requested_services,
      event_date: input.event_date,
      event_location: input.event_location,
      message: input.message ? input.message : null,
      status: "NEW",
      client_request_id: clientRequestId,
      created_at: new Date().toISOString(),
    };

    records.push(newRecord);
    await writeFile(filePath, JSON.stringify(records, null, 2), "utf-8");

    return {
      reference_number: newRecord.reference_number,
      status: newRecord.status,
      created_at: newRecord.created_at,
    };
  };

  const next = localWriteQueue.then(run, run);
  localWriteQueue = next.catch(() => undefined);
  return next;
}

export async function createBookingRequest(input: ValidatedBookingRequest): Promise<BookingReceipt> {
  const backend = getStorageBackend();

  if (backend === "supabase") {
    return saveToSupabase(input);
  }
  if (backend === "local") {
    return saveToLocalFile(input);
  }

  throw new StorageConfigurationError(
    "Booking storage is not configured. Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or set BOOKING_STORAGE_MODE=local for local demo storage)."
  );
}
