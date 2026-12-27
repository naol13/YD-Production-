import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  createBookingSchema,
  getTodayInAddisAbaba,
  isValidFutureOrTodayDate,
  isValidPhoneNumber,
} from "../booking-schema";
import { generateBookingReference } from "../reference";
import { createBookingRequest, StorageConfigurationError } from "../booking-repository";
import { resetRateLimitForTests } from "../rate-limit";
import { GET, POST } from "@/app/api/bookings/route";

describe("YD Creative Hub — Booking Validation & Reference Generation", () => {
  const fixedNow = new Date("2026-12-18T10:00:00Z");

  it("computes today in Africa/Addis_Ababa and rejects past dates (TC-03)", () => {
    expect(getTodayInAddisAbaba(fixedNow)).toBe("2026-12-18");
    expect(isValidFutureOrTodayDate("2026-12-18", fixedNow)).toBe(true);
    expect(isValidFutureOrTodayDate("2026-12-25", fixedNow)).toBe(true);
    expect(isValidFutureOrTodayDate("2026-12-17", fixedNow)).toBe(false);
    expect(isValidFutureOrTodayDate("2026-02-30", fixedNow)).toBe(false);
  });

  it("validates Ethiopian and international phone numbers (TC-02)", () => {
    expect(isValidPhoneNumber("0916445202")).toBe(true);
    expect(isValidPhoneNumber("0910893008")).toBe(true);
    expect(isValidPhoneNumber("+251916445202")).toBe(true);
    expect(isValidPhoneNumber("0712345678")).toBe(true);
    expect(isValidPhoneNumber("12345")).toBe(false);
    expect(isValidPhoneNumber("abc-phone")).toBe(false);
    expect(isValidPhoneNumber("0000000000")).toBe(false);
  });

  it("blocks submission when required fields are empty or invalid (TC-01)", () => {
    const schema = createBookingSchema(fixedNow);
    const result = schema.safeParse({
      customer_name: "   ",
      phone_number: "",
      event_type: "",
      requested_services: [],
      event_date: "",
      event_location: "",
      privacy_acknowledged: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = new Set(result.error.issues.map((i) => i.path[0]));
      expect(fields.has("customer_name")).toBe(true);
      expect(fields.has("phone_number")).toBe(true);
      expect(fields.has("event_type")).toBe(true);
      expect(fields.has("requested_services")).toBe(true);
      expect(fields.has("event_date")).toBe(true);
      expect(fields.has("event_location")).toBe(true);
      expect(fields.has("privacy_acknowledged")).toBe(true);
    }
  });

  it("generates unique collision-resistant reference numbers (TC-05)", () => {
    const refs = new Set(Array.from({ length: 50 }, () => generateBookingReference(fixedNow)));
    expect(refs.size).toBe(50);
    for (const ref of refs) {
      expect(ref).toMatch(/^YD-2026-[A-Z2-9]{6}$/);
    }
  });
});

describe("YD Creative Hub — Booking Repository & API Route", () => {
  let tempDir: string;
  let dataFile: string;
  const originalEnv = { ...process.env };

  beforeEach(() => {
    tempDir = mkdtempSync(path.join(os.tmpdir(), "yd-hub-test-"));
    dataFile = path.join(tempDir, "bookings.json");
    process.env.BOOKING_STORAGE_MODE = "local";
    process.env.BOOKING_DATA_FILE = dataFile;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    resetRateLimitForTests();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("stores valid requests, generates unique references, and deduplicates by client_request_id (TC-04, TC-05, TC-07)", async () => {
    const schema = createBookingSchema();
    const valid1 = schema.parse({
      customer_name: "Abebe Kebede",
      phone_number: "0916445202",
      event_type: "Wedding",
      requested_services: ["photography", "videography"],
      event_date: "2099-05-20",
      event_location: "Dilla, Ethiopia",
      message: "Full day coverage inquiry.",
      privacy_acknowledged: true,
      client_request_id: "req-1111",
    });

    const first = await createBookingRequest(valid1);
    const duplicate = await createBookingRequest(valid1);

    expect(first.reference_number).toBe(duplicate.reference_number);
    expect(duplicate.duplicate).toBe(true);

    const valid2 = schema.parse({
      customer_name: "Sara Tadesse",
      phone_number: "0910893008",
      event_type: "Baby Shower",
      requested_services: ["photography"],
      event_date: "2099-06-15",
      event_location: "Dilla Town",
      privacy_acknowledged: true,
      client_request_id: "req-2222",
    });

    const second = await createBookingRequest(valid2);
    expect(second.reference_number).not.toBe(first.reference_number);

    const saved = JSON.parse(readFileSync(dataFile, "utf-8"));
    expect(saved).toHaveLength(2);
    expect(saved[0].status).toBe("NEW");
  });

  it("fails honestly when storage is not configured (TC-06)", async () => {
    delete process.env.BOOKING_STORAGE_MODE;

    const req = new NextRequest("http://localhost:3000/api/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        customer_name: "Test User",
        phone_number: "0916445202",
        event_type: "Wedding",
        requested_services: ["photography"],
        event_date: "2099-07-01",
        event_location: "Dilla",
        privacy_acknowledged: true,
      }),
    });

    const res = await POST(req);
    const json = await res.json();
    expect(res.status).toBe(503);
    expect(json.ok).toBe(false);
    expect(json.referenceNumber).toBeUndefined();
    await expect(
      createBookingRequest(
        createBookingSchema().parse({
          customer_name: "Test User",
          phone_number: "0916445202",
          event_type: "Wedding",
          requested_services: ["photography"],
          event_date: "2099-07-01",
          event_location: "Dilla",
          privacy_acknowledged: true,
        })
      )
    ).rejects.toBeInstanceOf(StorageConfigurationError);
  });

  it("rejects GET /api/bookings so private inquiries are never exposed (TC-08)", async () => {
    const res = await GET();
    expect(res.status).toBe(405);
  });
});
