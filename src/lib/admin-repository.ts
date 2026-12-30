import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { siteContent } from "@/content/siteContent";
import { categoryLabelAmharicMap } from "./i18n";
import type {
  AdminBookingRecord,
  AdminDashboardSummary,
  BookingStatus,
  CmsDataStore,
  DeliverableRecord,
  DeliveryGalleryRecord,
  PricingChangeLogEntry,
  PricingStore,
  ProjectInternalStatus,
  ProjectRecord,
  RevisionDecision,
  RevisionRequestRecord,
} from "./admin-types";
import { getDefaultPricingStore, mergePricingWithDefaults } from "./pricing";
import {
  confineLocalPath,
  getBackendMode,
  getSupabaseAdminClient,
  PRIVATE_DELIVERABLES_BUCKET,
  sanitizeFileName,
  validateExternalDeliverableUrl,
} from "./supabase-server";

interface AdminStoreFile {
  projects: ProjectRecord[];
  galleries: DeliveryGalleryRecord[];
  deliverables: DeliverableRecord[];
  revisions: RevisionRequestRecord[];
}

const CMS_OVERRIDE_KEY = "site_cms";
const SIGNED_URL_TTL_SECONDS = 60;

let writeQueue: Promise<unknown> = Promise.resolve();

function getDataDir(): string {
  return process.env.YD_DATA_DIR || path.join(process.cwd(), ".data");
}

function getBookingsFilePath(): string {
  return process.env.BOOKING_DATA_FILE || path.join(getDataDir(), "bookings.json");
}

function getAdminStorePath(): string {
  return path.join(getDataDir(), "admin-store.json");
}

function getCmsStorePath(): string {
  return path.join(getDataDir(), "cms-content.json");
}

export function getPrivateDeliverablesBaseDir(): string {
  return path.join(getDataDir(), "private-deliverables");
}

export function getPrivateDeliverablesDir(projectId: string): string {
  const safeProjectId = projectId.replace(/[^\w\-]+/g, "");
  return path.join(getPrivateDeliverablesBaseDir(), safeProjectId || "default");
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => undefined);
  return next;
}

async function readJsonSafe<T>(filePath: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") return fallback;
    throw err;
  }
}

async function writeJsonSafe(filePath: string, data: unknown): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

async function readAdminStore(): Promise<AdminStoreFile> {
  const data = await readJsonSafe<Partial<AdminStoreFile>>(getAdminStorePath(), {});
  return {
    projects: data.projects ?? [],
    galleries: data.galleries ?? [],
    deliverables: (data.deliverables ?? []).map((d, i) => ({
      ...d,
      sort_order: typeof d.sort_order === "number" ? d.sort_order : i,
      revision_id: d.revision_id ?? null,
      replaced_from_id: d.replaced_from_id ?? null,
    })),
    revisions: data.revisions ?? [],
  };
}

function createSecureToken(): string {
  return randomBytes(24).toString("base64url");
}

function isSupabaseMode(): boolean {
  return getBackendMode() === "supabase";
}

function sortDeliverables(list: DeliverableRecord[]): DeliverableRecord[] {
  return [...list].sort((a, b) => {
    const orderA = typeof a.sort_order === "number" ? a.sort_order : 0;
    const orderB = typeof b.sort_order === "number" ? b.sort_order : 0;
    if (orderA !== orderB) return orderA - orderB;
    return a.created_at < b.created_at ? 1 : -1;
  });
}

function detectMediaType(mimeType: string): "image" | "video" | "other" {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  return "other";
}

function mapSupabaseDeliverable(row: Record<string, unknown>): DeliverableRecord {
  return {
    id: String(row.id),
    gallery_id: String(row.gallery_id),
    project_id: String(row.project_id),
    file_name: String(row.file_name),
    mime_type: String(row.mime_type || "application/octet-stream"),
    media_type: (row.media_type as "image" | "video" | "other") || "other",
    storage_mode: (row.storage_mode as "local" | "external" | "supabase") || "supabase",
    storage_path: row.storage_path ? String(row.storage_path) : null,
    external_url: row.external_url ? String(row.external_url) : null,
    file_size_bytes:
      typeof row.file_size_bytes === "number" ? row.file_size_bytes : null,
    allow_preview: Boolean(row.allow_preview),
    allow_download: Boolean(row.allow_download),
    version: typeof row.version === "number" ? row.version : 1,
    sort_order: typeof row.sort_order === "number" ? row.sort_order : 0,
    revision_id: row.revision_id ? String(row.revision_id) : null,
    replaced_from_id: row.replaced_from_id ? String(row.replaced_from_id) : null,
    created_at: String(row.created_at),
  };
}

function mapSupabaseProject(
  row: Record<string, unknown>,
  refMap?: Map<string, string>
): ProjectRecord {
  const bookingId = String(row.booking_id);
  const embedded = row.booking_requests as { reference_number?: string } | null | undefined;
  const bookingRef =
    (typeof row.booking_reference === "string" && row.booking_reference) ||
    embedded?.reference_number ||
    refMap?.get(bookingId) ||
    bookingId.slice(0, 8).toUpperCase();

  return {
    id: String(row.id),
    booking_id: bookingId,
    booking_reference: bookingRef,
    title: String(row.title),
    customer_name: String(row.customer_name),
    phone_number: String(row.phone_number),
    event_type: String(row.event_type),
    event_date: String(row.event_date),
    event_location: String(row.event_location),
    internal_status: row.internal_status as ProjectInternalStatus,
    delivery_notes: row.delivery_notes ? String(row.delivery_notes) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

/* ---------------- BOOKINGS ---------------- */

export async function listAdminBookings(): Promise<AdminBookingRecord[]> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("booking_requests")
      .select(
        "id, reference_number, customer_name, phone_number, event_type, requested_services, event_date, event_location, message, status, internal_notes, client_request_id, created_at"
      )
      .order("created_at", { ascending: false });
    if (error) throw new Error("Unable to load booking requests.");
    return (data || []).map((row) => ({
      id: String(row.id),
      reference_number: String(row.reference_number),
      customer_name: String(row.customer_name),
      phone_number: String(row.phone_number),
      event_type: String(row.event_type),
      requested_services: Array.isArray(row.requested_services)
        ? (row.requested_services as string[])
        : [],
      event_date: String(row.event_date),
      event_location: String(row.event_location),
      message: row.message ? String(row.message) : null,
      status: row.status as BookingStatus,
      internal_notes: row.internal_notes ? String(row.internal_notes) : null,
      client_request_id: row.client_request_id ? String(row.client_request_id) : null,
      created_at: String(row.created_at),
    }));
  }

  const raw = await readJsonSafe<AdminBookingRecord[]>(getBookingsFilePath(), []);
  return raw
    .map((b) => ({
      ...b,
      internal_notes: b.internal_notes ?? null,
    }))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function updateAdminBooking(
  id: string,
  updates: { status?: BookingStatus; internal_notes?: string | null }
): Promise<AdminBookingRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const patch: Record<string, unknown> = {};
    if (updates.status !== undefined) patch.status = updates.status;
    if (updates.internal_notes !== undefined) patch.internal_notes = updates.internal_notes;

    const { data, error } = await supabase
      .from("booking_requests")
      .update(patch)
      .eq("id", id)
      .select(
        "id, reference_number, customer_name, phone_number, event_type, requested_services, event_date, event_location, message, status, internal_notes, client_request_id, created_at"
      )
      .maybeSingle();

    if (error || !data) return null;
    return {
      id: String(data.id),
      reference_number: String(data.reference_number),
      customer_name: String(data.customer_name),
      phone_number: String(data.phone_number),
      event_type: String(data.event_type),
      requested_services: Array.isArray(data.requested_services)
        ? (data.requested_services as string[])
        : [],
      event_date: String(data.event_date),
      event_location: String(data.event_location),
      message: data.message ? String(data.message) : null,
      status: data.status as BookingStatus,
      internal_notes: data.internal_notes ? String(data.internal_notes) : null,
      client_request_id: data.client_request_id ? String(data.client_request_id) : null,
      created_at: String(data.created_at),
    };
  }

  return enqueue(async () => {
    const filePath = getBookingsFilePath();
    const list = await readJsonSafe<AdminBookingRecord[]>(filePath, []);
    const idx = list.findIndex((b) => b.id === id);
    if (idx === -1) return null;

    const updated: AdminBookingRecord = {
      ...list[idx],
      status: updates.status ?? list[idx].status,
      internal_notes:
        updates.internal_notes !== undefined
          ? updates.internal_notes
          : list[idx].internal_notes ?? null,
    };
    list[idx] = updated;
    await writeJsonSafe(filePath, list);
    return updated;
  });
}

/* ---------------- PROJECTS ---------------- */

export async function listProjects(): Promise<ProjectRecord[]> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("projects")
      .select("*, booking_requests(reference_number)")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Unable to load projects.");
    return (data || []).map((row) => mapSupabaseProject(row as Record<string, unknown>));
  }

  const store = await readAdminStore();
  return [...store.projects].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function getProjectById(id: string): Promise<ProjectRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("projects")
      .select("*, booking_requests(reference_number)")
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return null;
    return mapSupabaseProject(data as Record<string, unknown>);
  }

  const store = await readAdminStore();
  return store.projects.find((p) => p.id === id) || null;
}

export async function createProjectFromBooking(bookingId: string): Promise<{
  project?: ProjectRecord;
  error?: string;
  statusCode?: number;
}> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: booking, error: bErr } = await supabase
      .from("booking_requests")
      .select("*")
      .eq("id", bookingId)
      .maybeSingle();

    if (bErr || !booking) {
      return { error: "Booking request not found.", statusCode: 404 };
    }
    if (booking.status !== "CONFIRMED") {
      return {
        error: "A project can only be created from a CONFIRMED booking (BR-02).",
        statusCode: 400,
      };
    }

    const { data: existing } = await supabase
      .from("projects")
      .select("*, booking_requests(reference_number)")
      .eq("booking_id", bookingId)
      .maybeSingle();
    if (existing) {
      return {
        project: mapSupabaseProject(existing as Record<string, unknown>),
        statusCode: 200,
      };
    }

    const { data: created, error: cErr } = await supabase
      .from("projects")
      .insert({
        booking_id: booking.id,
        title: `${booking.customer_name} — ${booking.event_type}`,
        customer_name: booking.customer_name,
        phone_number: booking.phone_number,
        event_type: booking.event_type,
        event_date: booking.event_date,
        event_location: booking.event_location,
        internal_status: "BOOKING_CONFIRMED",
        delivery_notes: null,
      })
      .select("*, booking_requests(reference_number)")
      .single();

    if (cErr || !created) {
      return { error: "Unable to create project record.", statusCode: 500 };
    }
    return {
      project: mapSupabaseProject(created as Record<string, unknown>),
      statusCode: 201,
    };
  }

  return enqueue(async () => {
    const bookings = await readJsonSafe<AdminBookingRecord[]>(getBookingsFilePath(), []);
    const booking = bookings.find((b) => b.id === bookingId);
    if (!booking) {
      return { error: "Booking request not found.", statusCode: 404 };
    }
    if (booking.status !== "CONFIRMED") {
      return {
        error: "A project can only be created from a CONFIRMED booking (BR-02).",
        statusCode: 400,
      };
    }

    const store = await readAdminStore();
    const existing = store.projects.find((p) => p.booking_id === bookingId);
    if (existing) {
      return { project: existing, statusCode: 200 };
    }

    const now = new Date().toISOString();
    const project: ProjectRecord = {
      id: randomUUID(),
      booking_id: booking.id,
      booking_reference: booking.reference_number,
      title: `${booking.customer_name} — ${booking.event_type}`,
      customer_name: booking.customer_name,
      phone_number: booking.phone_number,
      event_type: booking.event_type,
      event_date: booking.event_date,
      event_location: booking.event_location,
      internal_status: "BOOKING_CONFIRMED",
      delivery_notes: null,
      created_at: now,
      updated_at: now,
    };

    store.projects.push(project);
    await writeJsonSafe(getAdminStorePath(), store);
    return { project, statusCode: 201 };
  });
}

export async function updateProject(
  id: string,
  updates: {
    internal_status?: ProjectInternalStatus;
    delivery_notes?: string | null;
    title?: string;
  }
): Promise<ProjectRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (updates.title?.trim()) patch.title = updates.title.trim();
    if (updates.internal_status !== undefined) {
      patch.internal_status = updates.internal_status;
    }
    if (updates.delivery_notes !== undefined) {
      patch.delivery_notes = updates.delivery_notes;
    }

    const { data, error } = await supabase
      .from("projects")
      .update(patch)
      .eq("id", id)
      .select("*, booking_requests(reference_number)")
      .maybeSingle();

    if (error || !data) return null;
    return mapSupabaseProject(data as Record<string, unknown>);
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) return null;

    const current = store.projects[idx];
    const updated: ProjectRecord = {
      ...current,
      title: updates.title?.trim() || current.title,
      internal_status: updates.internal_status ?? current.internal_status,
      delivery_notes:
        updates.delivery_notes !== undefined
          ? updates.delivery_notes
          : current.delivery_notes,
      updated_at: new Date().toISOString(),
    };
    store.projects[idx] = updated;
    await writeJsonSafe(getAdminStorePath(), store);
    return updated;
  });
}

/* ---------------- PRIVATE GALLERIES & DELIVERABLES ---------------- */

export async function listGalleries(): Promise<DeliveryGalleryRecord[]> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("delivery_galleries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Unable to load delivery galleries.");
    return (data || []) as DeliveryGalleryRecord[];
  }

  const store = await readAdminStore();
  return store.galleries;
}

export async function getOrCreateGalleryForProject(
  projectId: string
): Promise<DeliveryGalleryRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: project } = await supabase
      .from("projects")
      .select("id")
      .eq("id", projectId)
      .maybeSingle();
    if (!project) return null;

    const { data: existing } = await supabase
      .from("delivery_galleries")
      .select("*")
      .eq("project_id", projectId)
      .maybeSingle();
    if (existing) return existing as DeliveryGalleryRecord;

    const { data: created, error } = await supabase
      .from("delivery_galleries")
      .insert({
        project_id: projectId,
        access_token: createSecureToken(),
        is_active: true,
        expires_at: null,
        delivered_at: null,
      })
      .select("*")
      .single();

    if (error || !created) return null;
    return created as DeliveryGalleryRecord;
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const project = store.projects.find((p) => p.id === projectId);
    if (!project) return null;

    const existing = store.galleries.find((g) => g.project_id === projectId);
    if (existing) return existing;

    const now = new Date().toISOString();
    const gallery: DeliveryGalleryRecord = {
      id: randomUUID(),
      project_id: projectId,
      access_token: createSecureToken(),
      is_active: true,
      expires_at: null,
      delivered_at: null,
      created_at: now,
      updated_at: now,
    };

    store.galleries.push(gallery);
    await writeJsonSafe(getAdminStorePath(), store);
    return gallery;
  });
}

export async function updateGalleryAccess(
  galleryId: string,
  action: {
    regenerate?: boolean;
    is_active?: boolean;
    mark_delivered?: boolean;
    expires_at?: string | null;
  }
): Promise<DeliveryGalleryRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: current } = await supabase
      .from("delivery_galleries")
      .select("*")
      .eq("id", galleryId)
      .maybeSingle();
    if (!current) return null;

    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { updated_at: now };
    if (action.regenerate) patch.access_token = createSecureToken();
    if (action.is_active !== undefined) patch.is_active = action.is_active;
    if (action.expires_at !== undefined) patch.expires_at = action.expires_at;
    if (action.mark_delivered) patch.delivered_at = now;

    const { data: updated, error } = await supabase
      .from("delivery_galleries")
      .update(patch)
      .eq("id", galleryId)
      .select("*")
      .single();
    if (error || !updated) return null;

    if (action.mark_delivered) {
      await supabase
        .from("projects")
        .update({ internal_status: "DELIVERED", updated_at: now })
        .eq("id", current.project_id);
    }

    return updated as DeliveryGalleryRecord;
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const idx = store.galleries.findIndex((g) => g.id === galleryId);
    if (idx === -1) return null;

    const current = store.galleries[idx];
    const now = new Date().toISOString();

    const updated: DeliveryGalleryRecord = {
      ...current,
      access_token: action.regenerate ? createSecureToken() : current.access_token,
      is_active:
        action.is_active !== undefined ? action.is_active : current.is_active,
      expires_at:
        action.expires_at !== undefined ? action.expires_at : current.expires_at,
      delivered_at: action.mark_delivered ? now : current.delivered_at,
      updated_at: now,
    };

    store.galleries[idx] = updated;

    if (action.mark_delivered) {
      const pIdx = store.projects.findIndex((p) => p.id === current.project_id);
      if (pIdx !== -1) {
        store.projects[pIdx] = {
          ...store.projects[pIdx],
          internal_status: "DELIVERED",
          updated_at: now,
        };
      }
    }

    await writeJsonSafe(getAdminStorePath(), store);
    return updated;
  });
}

export async function listDeliverablesForGallery(
  galleryId: string
): Promise<DeliverableRecord[]> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("deliverables")
      .select("*")
      .eq("gallery_id", galleryId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw new Error("Unable to load deliverables.");
    return (data || []).map((r) => mapSupabaseDeliverable(r as Record<string, unknown>));
  }

  const store = await readAdminStore();
  return sortDeliverables(store.deliverables.filter((d) => d.gallery_id === galleryId));
}

export async function listAllDeliverables(): Promise<DeliverableRecord[]> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("deliverables")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw new Error("Unable to load deliverables.");
    return (data || []).map((r) => mapSupabaseDeliverable(r as Record<string, unknown>));
  }

  const store = await readAdminStore();
  return sortDeliverables(store.deliverables);
}

export async function addDeliverableFile(params: {
  galleryId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  allowPreview?: boolean;
  allowDownload?: boolean;
  replaceDeliverableId?: string | null;
  revisionId?: string | null;
}): Promise<DeliverableRecord | null> {
  const safeFileName = sanitizeFileName(params.fileName);
  const mediaType = detectMediaType(params.mimeType || "application/octet-stream");
  const id = randomUUID();

  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: gallery } = await supabase
      .from("delivery_galleries")
      .select("id, project_id")
      .eq("id", params.galleryId)
      .maybeSingle();
    if (!gallery) return null;

    const { data: existingRows } = await supabase
      .from("deliverables")
      .select("id, file_name, version, sort_order, storage_path, storage_mode")
      .eq("gallery_id", params.galleryId);

    const existingList = existingRows || [];
    const targetReplace = params.replaceDeliverableId
      ? existingList.find((r) => r.id === params.replaceDeliverableId)
      : null;

    const sameNameCount = existingList.filter(
      (d) => String(d.file_name).toLowerCase() === safeFileName.toLowerCase()
    ).length;

    const nextVersion = targetReplace
      ? Number(targetReplace.version || 1) + 1
      : sameNameCount + 1;

    const maxOrder = existingList.reduce(
      (acc, r) => Math.max(acc, typeof r.sort_order === "number" ? r.sort_order : 0),
      -1
    );
    const sortOrder = targetReplace ? Number(targetReplace.sort_order ?? 0) : maxOrder + 1;

    const objectPath = `${gallery.project_id}/${id}-${safeFileName}`;
    const { error: uploadError } = await supabase.storage
      .from(PRIVATE_DELIVERABLES_BUCKET)
      .upload(objectPath, params.buffer, {
        contentType: params.mimeType || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      throw new Error("Unable to upload file to private Supabase storage.");
    }

    const { data: inserted, error: insertError } = await supabase
      .from("deliverables")
      .insert({
        id,
        gallery_id: gallery.id,
        project_id: gallery.project_id,
        file_name: safeFileName,
        mime_type: params.mimeType || "application/octet-stream",
        media_type: mediaType,
        storage_mode: "supabase",
        storage_path: objectPath,
        external_url: null,
        file_size_bytes: params.buffer.length,
        allow_preview: params.allowPreview ?? true,
        allow_download: params.allowDownload ?? true,
        version: nextVersion,
        sort_order: sortOrder,
        revision_id: params.revisionId || null,
        replaced_from_id: targetReplace ? String(targetReplace.id) : null,
      })
      .select("*")
      .single();

    if (insertError || !inserted) {
      await supabase.storage
        .from(PRIVATE_DELIVERABLES_BUCKET)
        .remove([objectPath])
        .catch(() => undefined);
      throw new Error("Unable to save deliverable metadata.");
    }

    if (params.revisionId) {
      await supabase
        .from("projects")
        .update({
          internal_status: "READY_FOR_DELIVERY",
          updated_at: new Date().toISOString(),
        })
        .eq("id", gallery.project_id);
    }

    return mapSupabaseDeliverable(inserted as Record<string, unknown>);
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const gallery = store.galleries.find((g) => g.id === params.galleryId);
    if (!gallery) return null;

    const galleryItems = store.deliverables.filter((d) => d.gallery_id === params.galleryId);
    const targetReplace = params.replaceDeliverableId
      ? galleryItems.find((d) => d.id === params.replaceDeliverableId)
      : null;

    const existingSameName = galleryItems.filter(
      (d) => d.file_name.toLowerCase() === safeFileName.toLowerCase()
    );
    const nextVersion = targetReplace
      ? (targetReplace.version || 1) + 1
      : existingSameName.length + 1;

    const maxOrder = galleryItems.reduce(
      (acc, item) => Math.max(acc, typeof item.sort_order === "number" ? item.sort_order : 0),
      -1
    );
    const sortOrder = targetReplace ? targetReplace.sort_order : maxOrder + 1;

    const targetDir = getPrivateDeliverablesDir(gallery.project_id);
    await mkdir(targetDir, { recursive: true });
    const fullPath = confineLocalPath(targetDir, path.join(targetDir, `${id}-${safeFileName}`));
    if (!fullPath) {
      throw new Error("Invalid file storage path.");
    }
    await writeFile(fullPath, params.buffer);

    const record: DeliverableRecord = {
      id,
      gallery_id: gallery.id,
      project_id: gallery.project_id,
      file_name: safeFileName,
      mime_type: params.mimeType || "application/octet-stream",
      media_type: mediaType,
      storage_mode: "local",
      storage_path: fullPath,
      external_url: null,
      file_size_bytes: params.buffer.length,
      allow_preview: params.allowPreview ?? true,
      allow_download: params.allowDownload ?? true,
      version: nextVersion,
      sort_order: sortOrder,
      revision_id: params.revisionId || null,
      replaced_from_id: targetReplace?.id ?? null,
      created_at: new Date().toISOString(),
    };

    store.deliverables.push(record);

    if (params.revisionId) {
      const pIdx = store.projects.findIndex((p) => p.id === gallery.project_id);
      if (pIdx !== -1) {
        store.projects[pIdx] = {
          ...store.projects[pIdx],
          internal_status: "READY_FOR_DELIVERY",
          updated_at: new Date().toISOString(),
        };
      }
    }

    await writeJsonSafe(getAdminStorePath(), store);
    return record;
  });
}

export async function addExternalDeliverableLink(params: {
  galleryId: string;
  fileName: string;
  externalUrl: string;
  mediaType: "image" | "video" | "other";
  allowPreview?: boolean;
  allowDownload?: boolean;
  replaceDeliverableId?: string | null;
  revisionId?: string | null;
}): Promise<DeliverableRecord | null> {
  const safeUrl = validateExternalDeliverableUrl(params.externalUrl);
  if (!safeUrl) {
    throw new Error("External link must be a valid public http:// or https:// URL.");
  }

  const mimeType =
    params.mediaType === "image"
      ? "image/jpeg"
      : params.mediaType === "video"
      ? "video/mp4"
      : "application/octet-stream";

  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: gallery } = await supabase
      .from("delivery_galleries")
      .select("id, project_id")
      .eq("id", params.galleryId)
      .maybeSingle();
    if (!gallery) return null;

    const { data: existingRows } = await supabase
      .from("deliverables")
      .select("id, version, sort_order")
      .eq("gallery_id", params.galleryId);
    const existingList = existingRows || [];
    const targetReplace = params.replaceDeliverableId
      ? existingList.find((r) => r.id === params.replaceDeliverableId)
      : null;
    const maxOrder = existingList.reduce(
      (acc, r) => Math.max(acc, typeof r.sort_order === "number" ? r.sort_order : 0),
      -1
    );

    const { data: inserted, error } = await supabase
      .from("deliverables")
      .insert({
        gallery_id: gallery.id,
        project_id: gallery.project_id,
        file_name: params.fileName.trim(),
        mime_type: mimeType,
        media_type: params.mediaType,
        storage_mode: "external",
        storage_path: null,
        external_url: safeUrl,
        file_size_bytes: null,
        allow_preview: params.allowPreview ?? true,
        allow_download: params.allowDownload ?? true,
        version: targetReplace ? Number(targetReplace.version || 1) + 1 : 1,
        sort_order: targetReplace ? Number(targetReplace.sort_order ?? 0) : maxOrder + 1,
        revision_id: params.revisionId || null,
        replaced_from_id: targetReplace ? String(targetReplace.id) : null,
      })
      .select("*")
      .single();

    if (error || !inserted) throw new Error("Unable to save external deliverable link.");
    return mapSupabaseDeliverable(inserted as Record<string, unknown>);
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const gallery = store.galleries.find((g) => g.id === params.galleryId);
    if (!gallery) return null;

    const galleryItems = store.deliverables.filter((d) => d.gallery_id === params.galleryId);
    const targetReplace = params.replaceDeliverableId
      ? galleryItems.find((d) => d.id === params.replaceDeliverableId)
      : null;
    const maxOrder = galleryItems.reduce(
      (acc, item) => Math.max(acc, typeof item.sort_order === "number" ? item.sort_order : 0),
      -1
    );

    const record: DeliverableRecord = {
      id: randomUUID(),
      gallery_id: gallery.id,
      project_id: gallery.project_id,
      file_name: params.fileName.trim(),
      mime_type: mimeType,
      media_type: params.mediaType,
      storage_mode: "external",
      storage_path: null,
      external_url: safeUrl,
      file_size_bytes: null,
      allow_preview: params.allowPreview ?? true,
      allow_download: params.allowDownload ?? true,
      version: targetReplace ? (targetReplace.version || 1) + 1 : 1,
      sort_order: targetReplace ? targetReplace.sort_order : maxOrder + 1,
      revision_id: params.revisionId || null,
      replaced_from_id: targetReplace?.id ?? null,
      created_at: new Date().toISOString(),
    };

    store.deliverables.push(record);
    await writeJsonSafe(getAdminStorePath(), store);
    return record;
  });
}

export async function updateDeliverablePermissions(
  deliverableId: string,
  updates: { allow_preview?: boolean; allow_download?: boolean; file_name?: string }
): Promise<DeliverableRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const patch: Record<string, unknown> = {};
    if (updates.allow_preview !== undefined) patch.allow_preview = updates.allow_preview;
    if (updates.allow_download !== undefined) patch.allow_download = updates.allow_download;
    if (updates.file_name?.trim()) patch.file_name = sanitizeFileName(updates.file_name);

    const { data, error } = await supabase
      .from("deliverables")
      .update(patch)
      .eq("id", deliverableId)
      .select("*")
      .maybeSingle();
    if (error || !data) return null;
    return mapSupabaseDeliverable(data as Record<string, unknown>);
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const idx = store.deliverables.findIndex((d) => d.id === deliverableId);
    if (idx === -1) return null;

    const current = store.deliverables[idx];
    const updated: DeliverableRecord = {
      ...current,
      file_name: updates.file_name?.trim()
        ? sanitizeFileName(updates.file_name)
        : current.file_name,
      allow_preview: updates.allow_preview ?? current.allow_preview,
      allow_download: updates.allow_download ?? current.allow_download,
    };
    store.deliverables[idx] = updated;
    await writeJsonSafe(getAdminStorePath(), store);
    return updated;
  });
}

export async function reorderDeliverables(
  galleryId: string,
  orderedIds: string[]
): Promise<DeliverableRecord[]> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    await Promise.all(
      orderedIds.map((id, idx) =>
        supabase
          .from("deliverables")
          .update({ sort_order: idx })
          .eq("id", id)
          .eq("gallery_id", galleryId)
      )
    );
    return listDeliverablesForGallery(galleryId);
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const orderMap = new Map<string, number>();
    orderedIds.forEach((id, idx) => orderMap.set(id, idx));

    let nextFallback = orderedIds.length;
    store.deliverables = store.deliverables.map((d) => {
      if (d.gallery_id !== galleryId) return d;
      if (orderMap.has(d.id)) {
        return { ...d, sort_order: orderMap.get(d.id)! };
      }
      return { ...d, sort_order: nextFallback++ };
    });

    await writeJsonSafe(getAdminStorePath(), store);
    return sortDeliverables(store.deliverables.filter((d) => d.gallery_id === galleryId));
  });
}

export async function deleteDeliverable(deliverableId: string): Promise<boolean> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: target } = await supabase
      .from("deliverables")
      .select("id, storage_mode, storage_path")
      .eq("id", deliverableId)
      .maybeSingle();
    if (!target) return false;

    if (target.storage_mode === "supabase" && target.storage_path) {
      await supabase.storage
        .from(PRIVATE_DELIVERABLES_BUCKET)
        .remove([String(target.storage_path)])
        .catch(() => undefined);
    }

    const { error } = await supabase
      .from("deliverables")
      .delete()
      .eq("id", deliverableId);
    return !error;
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const idx = store.deliverables.findIndex((d) => d.id === deliverableId);
    if (idx === -1) return false;

    const target = store.deliverables[idx];
    if (target.storage_mode === "local" && target.storage_path) {
      const confined = confineLocalPath(
        getPrivateDeliverablesBaseDir(),
        target.storage_path
      );
      if (confined) {
        await unlink(confined).catch(() => undefined);
      }
    }

    store.deliverables.splice(idx, 1);
    await writeJsonSafe(getAdminStorePath(), store);
    return true;
  });
}

export async function createSignedSupabaseDeliverableUrl(
  deliverable: DeliverableRecord,
  download: boolean
): Promise<string | null> {
  if (deliverable.storage_mode !== "supabase" || !deliverable.storage_path) {
    return null;
  }
  const supabase = getSupabaseAdminClient();
  const { data, error } = await supabase.storage
    .from(PRIVATE_DELIVERABLES_BUCKET)
    .createSignedUrl(deliverable.storage_path, SIGNED_URL_TTL_SECONDS, {
      download: download ? deliverable.file_name : false,
    });
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

/* ---------------- CLIENT DELIVERY ACCESS (PUBLIC TOKEN-BASED) ---------------- */

export async function getDeliveryBundleByToken(token: string): Promise<{
  status: "valid" | "not_found" | "revoked" | "expired";
  projectTitle?: string;
  eventType?: string;
  eventDate?: string;
  gallery?: DeliveryGalleryRecord;
  deliverables?: DeliverableRecord[];
  revisions?: {
    id: string;
    file_name_snapshot: string | null;
    customer_description: string;
    decision: RevisionDecision;
    response_details: string | null;
    created_at: string;
  }[];
}> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: gallery } = await supabase
      .from("delivery_galleries")
      .select("*")
      .eq("access_token", token)
      .maybeSingle();

    if (!gallery) return { status: "not_found" };
    if (!gallery.is_active) return { status: "revoked" };
    if (gallery.expires_at && new Date(String(gallery.expires_at)).getTime() <= Date.now()) {
      return { status: "expired" };
    }

    const [{ data: project }, { data: deliverables }, { data: revisions }] =
      await Promise.all([
        supabase
          .from("projects")
          .select("title, event_type, event_date")
          .eq("id", gallery.project_id)
          .maybeSingle(),
        supabase
          .from("deliverables")
          .select(
            "id, gallery_id, project_id, file_name, mime_type, media_type, storage_mode, external_url, file_size_bytes, allow_preview, allow_download, version, sort_order, revision_id, replaced_from_id, created_at"
          )
          .eq("gallery_id", gallery.id)
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false }),
        supabase
          .from("revision_requests")
          .select(
            "id, file_name_snapshot, customer_description, decision, response_details, created_at"
          )
          .eq("gallery_id", gallery.id)
          .order("created_at", { ascending: false }),
      ]);

    if (!project) return { status: "not_found" };

    return {
      status: "valid",
      projectTitle: String(project.title),
      eventType: String(project.event_type),
      eventDate: String(project.event_date),
      gallery: gallery as DeliveryGalleryRecord,
      deliverables: (deliverables || []).map((r) =>
        mapSupabaseDeliverable({ ...(r as Record<string, unknown>), storage_path: null })
      ),
      revisions: (revisions || []) as {
        id: string;
        file_name_snapshot: string | null;
        customer_description: string;
        decision: RevisionDecision;
        response_details: string | null;
        created_at: string;
      }[],
    };
  }

  const store = await readAdminStore();
  const gallery = store.galleries.find((g) => g.access_token === token);
  if (!gallery) return { status: "not_found" };
  if (!gallery.is_active) return { status: "revoked" };
  if (gallery.expires_at && new Date(gallery.expires_at).getTime() <= Date.now()) {
    return { status: "expired" };
  }

  const project = store.projects.find((p) => p.id === gallery.project_id);
  if (!project) return { status: "not_found" };

  // CL-15, CL-25: Return only assigned deliverables & non-internal revision summaries
  const deliverables = sortDeliverables(
    store.deliverables.filter((d) => d.gallery_id === gallery.id)
  );

  const revisions = store.revisions
    .filter((r) => r.gallery_id === gallery.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((r) => ({
      id: r.id,
      file_name_snapshot: r.file_name_snapshot,
      customer_description: r.customer_description,
      decision: r.decision,
      response_details: r.response_details,
      created_at: r.created_at,
    }));

  return {
    status: "valid",
    projectTitle: project.title,
    eventType: project.event_type,
    eventDate: project.event_date,
    gallery,
    deliverables,
    revisions,
  };
}

export async function getDeliverableForToken(
  token: string,
  deliverableId: string
): Promise<DeliverableRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: gallery } = await supabase
      .from("delivery_galleries")
      .select("id, is_active, expires_at")
      .eq("access_token", token)
      .maybeSingle();

    if (!gallery || !gallery.is_active) return null;
    if (gallery.expires_at && new Date(String(gallery.expires_at)).getTime() <= Date.now()) {
      return null;
    }

    const { data: deliverable } = await supabase
      .from("deliverables")
      .select("*")
      .eq("id", deliverableId)
      .eq("gallery_id", gallery.id)
      .maybeSingle();

    if (!deliverable) return null;
    return mapSupabaseDeliverable(deliverable as Record<string, unknown>);
  }

  const bundle = await getDeliveryBundleByToken(token);
  if (bundle.status !== "valid" || !bundle.deliverables) return null;
  return bundle.deliverables.find((d) => d.id === deliverableId) || null;
}

/* ---------------- REVISION REQUESTS ---------------- */

export async function createRevisionRequest(params: {
  token: string;
  deliverableId?: string | null;
  customerDescription: string;
  explanation?: string | null;
}): Promise<RevisionRequestRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data: gallery } = await supabase
      .from("delivery_galleries")
      .select("id, project_id, is_active, expires_at")
      .eq("access_token", params.token)
      .maybeSingle();

    if (!gallery || !gallery.is_active) return null;
    if (gallery.expires_at && new Date(String(gallery.expires_at)).getTime() <= Date.now()) {
      return null;
    }

    let fileNameSnapshot: string | null = null;
    let resolvedDeliverableId: string | null = null;
    if (params.deliverableId) {
      const { data: del } = await supabase
        .from("deliverables")
        .select("id, file_name")
        .eq("id", params.deliverableId)
        .eq("gallery_id", gallery.id)
        .maybeSingle();
      if (del) {
        resolvedDeliverableId = String(del.id);
        fileNameSnapshot = String(del.file_name);
      }
    }

    const { data: revision, error } = await supabase
      .from("revision_requests")
      .insert({
        project_id: gallery.project_id,
        gallery_id: gallery.id,
        deliverable_id: resolvedDeliverableId,
        file_name_snapshot: fileNameSnapshot,
        customer_description: params.customerDescription.trim(),
        explanation: params.explanation?.trim() || null,
        decision: "PENDING",
      })
      .select("*")
      .single();

    if (error || !revision) return null;

    await supabase
      .from("projects")
      .update({
        internal_status: "REVISION_REQUESTED",
        updated_at: new Date().toISOString(),
      })
      .eq("id", gallery.project_id);

    return revision as RevisionRequestRecord;
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const gallery = store.galleries.find((g) => g.access_token === params.token);
    if (!gallery || !gallery.is_active) return null;
    if (gallery.expires_at && new Date(gallery.expires_at).getTime() <= Date.now()) {
      return null;
    }

    const deliverable = params.deliverableId
      ? store.deliverables.find(
          (d) => d.id === params.deliverableId && d.gallery_id === gallery.id
        )
      : null;

    const now = new Date().toISOString();
    const revision: RevisionRequestRecord = {
      id: randomUUID(),
      project_id: gallery.project_id,
      gallery_id: gallery.id,
      deliverable_id: deliverable?.id ?? null,
      file_name_snapshot: deliverable?.file_name ?? null,
      customer_description: params.customerDescription.trim(),
      explanation: params.explanation?.trim() || null,
      decision: "PENDING",
      admin_notes: null,
      response_details: null,
      created_at: now,
      updated_at: now,
    };

    store.revisions.push(revision);

    const pIdx = store.projects.findIndex((p) => p.id === gallery.project_id);
    if (pIdx !== -1) {
      store.projects[pIdx] = {
        ...store.projects[pIdx],
        internal_status: "REVISION_REQUESTED",
        updated_at: now,
      };
    }

    await writeJsonSafe(getAdminStorePath(), store);
    return revision;
  });
}

export async function listRevisions(): Promise<RevisionRequestRecord[]> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase
      .from("revision_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error("Unable to load revision requests.");
    return (data || []) as RevisionRequestRecord[];
  }

  const store = await readAdminStore();
  return [...store.revisions].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function updateRevisionDecision(
  revisionId: string,
  updates: {
    decision: RevisionDecision;
    admin_notes?: string | null;
    response_details?: string | null;
  }
): Promise<RevisionRequestRecord | null> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = {
      decision: updates.decision,
      updated_at: now,
    };
    if (updates.admin_notes !== undefined) patch.admin_notes = updates.admin_notes;
    if (updates.response_details !== undefined) {
      patch.response_details = updates.response_details;
    }

    const { data, error } = await supabase
      .from("revision_requests")
      .update(patch)
      .eq("id", revisionId)
      .select("*")
      .maybeSingle();
    if (error || !data) return null;

    if (updates.decision === "ACCEPTED") {
      await supabase
        .from("projects")
        .update({ internal_status: "REVISION_IN_PROGRESS", updated_at: now })
        .eq("id", data.project_id);
    }

    return data as RevisionRequestRecord;
  }

  return enqueue(async () => {
    const store = await readAdminStore();
    const idx = store.revisions.findIndex((r) => r.id === revisionId);
    if (idx === -1) return null;

    const now = new Date().toISOString();
    const updated: RevisionRequestRecord = {
      ...store.revisions[idx],
      decision: updates.decision,
      admin_notes:
        updates.admin_notes !== undefined
          ? updates.admin_notes
          : store.revisions[idx].admin_notes,
      response_details:
        updates.response_details !== undefined
          ? updates.response_details
          : store.revisions[idx].response_details,
      updated_at: now,
    };
    store.revisions[idx] = updated;

    if (updates.decision === "ACCEPTED") {
      const pIdx = store.projects.findIndex((p) => p.id === updated.project_id);
      if (pIdx !== -1) {
        store.projects[pIdx] = {
          ...store.projects[pIdx],
          internal_status: "REVISION_IN_PROGRESS",
          updated_at: now,
        };
      }
    }

    await writeJsonSafe(getAdminStorePath(), store);
    return updated;
  });
}

/* ---------------- DASHBOARD SUMMARY ---------------- */

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  const [bookings, projects, revisions] = await Promise.all([
    listAdminBookings(),
    listProjects(),
    listRevisions(),
  ]);

  return {
    totalBookings: bookings.length,
    newBookings: bookings.filter((b) => b.status === "NEW").length,
    confirmedBookings: bookings.filter((b) => b.status === "CONFIRMED").length,
    activeProjects: projects.filter(
      (p) => p.internal_status !== "COMPLETED" && p.internal_status !== "ARCHIVED"
    ).length,
    pendingRevisions: revisions.filter((r) => r.decision === "PENDING").length,
    completedProjects: projects.filter(
      (p) => p.internal_status === "COMPLETED" || p.internal_status === "ARCHIVED"
    ).length,
  };
}

/* ---------------- WEBSITE CONTENT MANAGEMENT (CMS) ---------------- */

export function getDefaultCmsData(): CmsDataStore {
  return {
    services: siteContent.services.map((s) => ({
      id: s.id,
      slug: s.slug,
      title: s.title,
      category: s.category,
      shortDescription: s.shortDescription,
      details: s.details,
      idealFor: [...s.idealFor],
      pricingNote: s.pricingNote,
      published: true,
    })),
    portfolioCategories: siteContent.portfolioCategories.map((c) => ({
      id: c.id,
      label: c.label,
      labelAm: categoryLabelAmharicMap[c.id] || c.label,
      description: c.description,
    })),
    portfolio: siteContent.portfolioProjects.map((p) => ({
      slug: p.slug,
      title: p.title,
      categoryId: p.categoryId,
      categoryLabel: p.categoryLabel,
      summary: p.summary,
      description: p.description,
      location: p.location,
      mediaType: p.mediaType,
      mediaUrl: p.mediaUrl,
      mediaAlt: p.mediaAlt,
      published: true,
    })),
    settings: {
      aboutHeadline: siteContent.brand.name,
      aboutStory: [...siteContent.brand.aboutStory],
      phones: siteContent.contacts.phones.map((p) => ({
        display: p.display,
        label: p.label,
      })),
      tiktokHandle: siteContent.contacts.socialChannels[0].handle,
      tiktokUrl: siteContent.contacts.socialChannels[0].url || "",
      telegramHandle: siteContent.contacts.socialChannels[1].handle,
      telegramUrl: siteContent.contacts.socialChannels[1].url || "",
      whatsappHandle: siteContent.contacts.socialChannels[2].handle,
      whatsappUrl: siteContent.contacts.socialChannels[2].url || "",
      addressNote: siteContent.contacts.addressNote,
      mapUrl: siteContent.contacts.mapUrl || "",
    },
    pricing: getDefaultPricingStore(),
  };
}

function mergeCmsWithDefaults(stored: Partial<CmsDataStore> | null): CmsDataStore {
  const defaults = getDefaultCmsData();
  if (!stored) return defaults;
  const rawCategories =
    Array.isArray(stored.portfolioCategories) && stored.portfolioCategories.length > 0
      ? stored.portfolioCategories
      : defaults.portfolioCategories;
  const hasAll = rawCategories.some((c) => c.id === "all");
  const normalizedCategories = hasAll
    ? rawCategories
    : [defaults.portfolioCategories[0], ...rawCategories];

  return {
    services: Array.isArray(stored.services) ? stored.services : defaults.services,
    portfolioCategories: normalizedCategories.map((c) => ({
      id: String(c.id).trim(),
      label: String(c.label).trim(),
      labelAm:
        c.labelAm?.trim() || categoryLabelAmharicMap[String(c.id).trim()] || "",
      description: String(c.description || "").trim(),
    })),
    portfolio: Array.isArray(stored.portfolio) ? stored.portfolio : defaults.portfolio,
    settings: {
      ...defaults.settings,
      ...(stored.settings || {}),
      aboutStory: Array.isArray(stored.settings?.aboutStory)
        ? stored.settings.aboutStory
        : defaults.settings.aboutStory,
      phones:
        Array.isArray(stored.settings?.phones) && stored.settings.phones.length > 0
          ? stored.settings.phones
          : defaults.settings.phones,
    },
    pricing: mergePricingWithDefaults(stored.pricing),
  };
}

export async function getCmsData(): Promise<CmsDataStore> {
  if (isSupabaseMode()) {
    try {
      const supabase = getSupabaseAdminClient();
      const { data } = await supabase
        .from("website_content_overrides")
        .select("payload")
        .eq("key", CMS_OVERRIDE_KEY)
        .maybeSingle();
      return mergeCmsWithDefaults(
        (data?.payload as Partial<CmsDataStore> | null | undefined) ?? null
      );
    } catch {
      return getDefaultCmsData();
    }
  }

  const stored = await readJsonSafe<Partial<CmsDataStore> | null>(getCmsStorePath(), null);
  return mergeCmsWithDefaults(stored);
}

export async function saveCmsData(next: CmsDataStore): Promise<CmsDataStore> {
  if (isSupabaseMode()) {
    const supabase = getSupabaseAdminClient();
    const { error } = await supabase.from("website_content_overrides").upsert({
      key: CMS_OVERRIDE_KEY,
      payload: next,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Unable to save website content changes.");
    return next;
  }

  return enqueue(async () => {
    await writeJsonSafe(getCmsStorePath(), next);
    return next;
  });
}

export async function getPricingStore(): Promise<PricingStore> {
  const cms = await getCmsData();
  return mergePricingWithDefaults(cms.pricing);
}

export async function savePricingStore(
  nextPricing: PricingStore,
  logEntries: Omit<PricingChangeLogEntry, "id" | "timestamp">[] = []
): Promise<PricingStore> {
  const cms = await getCmsData();
  const prevPricing = mergePricingWithDefaults(cms.pricing);
  const now = new Date().toISOString();

  const appendedLogs: PricingChangeLogEntry[] = logEntries.map((entry) => ({
    id: randomUUID(),
    userEmail: entry.userEmail,
    action: entry.action,
    affectedItem: entry.affectedItem,
    summary: entry.summary,
    timestamp: now,
  }));

  const mergedLogs = [...appendedLogs, ...(prevPricing.activityLog || [])].slice(0, 200);
  const updatedPricing: PricingStore = {
    ...nextPricing,
    settings: {
      ...nextPricing.settings,
      currency: "ETB",
    },
    activityLog: mergedLogs,
  };

  await saveCmsData({
    ...cms,
    pricing: updatedPricing,
  });

  return updatedPricing;
}
