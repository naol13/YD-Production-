import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { siteContent } from "@/content/siteContent";
import type {
  AdminBookingRecord,
  AdminDashboardSummary,
  BookingStatus,
  CmsDataStore,
  DeliverableRecord,
  DeliveryGalleryRecord,
  ProjectInternalStatus,
  ProjectRecord,
  RevisionDecision,
  RevisionRequestRecord,
} from "./admin-types";

interface AdminStoreFile {
  projects: ProjectRecord[];
  galleries: DeliveryGalleryRecord[];
  deliverables: DeliverableRecord[];
  revisions: RevisionRequestRecord[];
}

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

export function getPrivateDeliverablesDir(projectId: string): string {
  return path.join(getDataDir(), "private-deliverables", projectId);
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
  return readJsonSafe<AdminStoreFile>(getAdminStorePath(), {
    projects: [],
    galleries: [],
    deliverables: [],
    revisions: [],
  });
}

function createSecureToken(): string {
  return randomBytes(24).toString("base64url");
}

/* ---------------- BOOKINGS ---------------- */

export async function listAdminBookings(): Promise<AdminBookingRecord[]> {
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
  const store = await readAdminStore();
  return [...store.projects].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function getProjectById(id: string): Promise<ProjectRecord | null> {
  const store = await readAdminStore();
  return store.projects.find((p) => p.id === id) || null;
}

export async function createProjectFromBooking(bookingId: string): Promise<{
  project?: ProjectRecord;
  error?: string;
  statusCode?: number;
}> {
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
  const store = await readAdminStore();
  return store.galleries;
}

export async function getOrCreateGalleryForProject(
  projectId: string
): Promise<DeliveryGalleryRecord | null> {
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
  const store = await readAdminStore();
  return store.deliverables
    .filter((d) => d.gallery_id === galleryId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
}

export async function listAllDeliverables(): Promise<DeliverableRecord[]> {
  const store = await readAdminStore();
  return store.deliverables;
}

export async function addDeliverableFile(params: {
  galleryId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  allowPreview?: boolean;
  allowDownload?: boolean;
}): Promise<DeliverableRecord | null> {
  return enqueue(async () => {
    const store = await readAdminStore();
    const gallery = store.galleries.find((g) => g.id === params.galleryId);
    if (!gallery) return null;

    const existingSameName = store.deliverables.filter(
      (d) =>
        d.gallery_id === params.galleryId &&
        d.file_name.toLowerCase() === params.fileName.toLowerCase()
    );
    const nextVersion = existingSameName.length + 1;

    const safeFileName = path.basename(params.fileName).replace(/[^\w.\-() ]+/g, "_");
    const id = randomUUID();
    const diskName = `${id}-${safeFileName}`;
    const targetDir = getPrivateDeliverablesDir(gallery.project_id);
    await mkdir(targetDir, { recursive: true });
    const fullPath = path.join(targetDir, diskName);
    await writeFile(fullPath, params.buffer);

    const mediaType: "image" | "video" | "other" = params.mimeType.startsWith("image/")
      ? "image"
      : params.mimeType.startsWith("video/")
      ? "video"
      : "other";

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
      created_at: new Date().toISOString(),
    };

    store.deliverables.push(record);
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
}): Promise<DeliverableRecord | null> {
  return enqueue(async () => {
    const store = await readAdminStore();
    const gallery = store.galleries.find((g) => g.id === params.galleryId);
    if (!gallery) return null;

    const record: DeliverableRecord = {
      id: randomUUID(),
      gallery_id: gallery.id,
      project_id: gallery.project_id,
      file_name: params.fileName.trim(),
      mime_type:
        params.mediaType === "image"
          ? "image/jpeg"
          : params.mediaType === "video"
          ? "video/mp4"
          : "application/octet-stream",
      media_type: params.mediaType,
      storage_mode: "external",
      storage_path: null,
      external_url: params.externalUrl.trim(),
      file_size_bytes: null,
      allow_preview: params.allowPreview ?? true,
      allow_download: params.allowDownload ?? true,
      version: 1,
      created_at: new Date().toISOString(),
    };

    store.deliverables.push(record);
    await writeJsonSafe(getAdminStorePath(), store);
    return record;
  });
}

export async function updateDeliverablePermissions(
  deliverableId: string,
  updates: { allow_preview?: boolean; allow_download?: boolean }
): Promise<DeliverableRecord | null> {
  return enqueue(async () => {
    const store = await readAdminStore();
    const idx = store.deliverables.findIndex((d) => d.id === deliverableId);
    if (idx === -1) return null;

    const updated: DeliverableRecord = {
      ...store.deliverables[idx],
      allow_preview: updates.allow_preview ?? store.deliverables[idx].allow_preview,
      allow_download: updates.allow_download ?? store.deliverables[idx].allow_download,
    };
    store.deliverables[idx] = updated;
    await writeJsonSafe(getAdminStorePath(), store);
    return updated;
  });
}

export async function deleteDeliverable(deliverableId: string): Promise<boolean> {
  return enqueue(async () => {
    const store = await readAdminStore();
    const idx = store.deliverables.findIndex((d) => d.id === deliverableId);
    if (idx === -1) return false;

    const target = store.deliverables[idx];
    if (target.storage_mode === "local" && target.storage_path) {
      await unlink(target.storage_path).catch(() => undefined);
    }

    store.deliverables.splice(idx, 1);
    await writeJsonSafe(getAdminStorePath(), store);
    return true;
  });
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
  const deliverables = store.deliverables
    .filter((d) => d.gallery_id === gallery.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));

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

    // Update internal project status to REVISION_REQUESTED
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

    // AD-26: When a revision is accepted, update internal project status to REVISION_IN_PROGRESS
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
  const [bookings, store] = await Promise.all([
    listAdminBookings(),
    readAdminStore(),
  ]);

  return {
    totalBookings: bookings.length,
    newBookings: bookings.filter((b) => b.status === "NEW").length,
    confirmedBookings: bookings.filter((b) => b.status === "CONFIRMED").length,
    activeProjects: store.projects.filter(
      (p) => p.internal_status !== "COMPLETED" && p.internal_status !== "ARCHIVED"
    ).length,
    pendingRevisions: store.revisions.filter((r) => r.decision === "PENDING").length,
    completedProjects: store.projects.filter(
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
  };
}

export async function getCmsData(): Promise<CmsDataStore> {
  const defaults = getDefaultCmsData();
  const stored = await readJsonSafe<Partial<CmsDataStore> | null>(getCmsStorePath(), null);
  if (!stored) return defaults;
  return {
    services: stored.services ?? defaults.services,
    portfolio: stored.portfolio ?? defaults.portfolio,
    settings: stored.settings ?? defaults.settings,
  };
}

export async function saveCmsData(next: CmsDataStore): Promise<CmsDataStore> {
  return enqueue(async () => {
    await writeJsonSafe(getCmsStorePath(), next);
    return next;
  });
}
