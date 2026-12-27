import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import {
  createAdminSessionToken,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from "../admin-auth";
import { createBookingSchema } from "../booking-schema";
import { createBookingRequest } from "../booking-repository";
import {
  addDeliverableFile,
  createProjectFromBooking,
  createRevisionRequest,
  getDeliveryBundleByToken,
  getOrCreateGalleryForProject,
  listAdminBookings,
  listProjects,
  updateAdminBooking,
  updateGalleryAccess,
  updateRevisionDecision,
} from "../admin-repository";
import { GET as getAdminOverview } from "@/app/api/admin/overview/route";
import { GET as getDeliveryRoute } from "@/app/api/delivery/[token]/route";

describe("Admin Auth & Lifecycle Integration (SRS v1.1)", () => {
  let tempDir: string;
  const originalEnv = { ...process.env };

  beforeEach(() => {
    tempDir = mkdtempSync(path.join(os.tmpdir(), "yd-admin-test-"));
    process.env.BOOKING_STORAGE_MODE = "local";
    process.env.YD_DATA_DIR = tempDir;
    process.env.BOOKING_DATA_FILE = path.join(tempDir, "bookings.json");
    process.env.ADMIN_EMAIL = "admin@ydproduction.local";
    process.env.ADMIN_PASSWORD = "test-password-123";
    process.env.ADMIN_SESSION_SECRET = "test-secret-xyz";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    rmSync(tempDir, { recursive: true, force: true });
  });

  it("verifies admin credentials and HMAC session tokens, and blocks unauthenticated overview calls", async () => {
    expect(verifyAdminCredentials("admin@ydproduction.local", "test-password-123")).toBe(true);
    expect(verifyAdminCredentials("admin@ydproduction.local", "wrong")).toBe(false);

    const token = createAdminSessionToken("admin@ydproduction.local");
    expect(verifyAdminSessionToken(token)?.email).toBe("admin@ydproduction.local");
    expect(verifyAdminSessionToken(`${token}tampered`)).toBeNull();

    const unauthRes = await getAdminOverview();
    expect(unauthRes.status).toBe(401);
  });

  it("enforces confirmed booking rule (BR-02), private delivery access, revocation, and revision workflow", async () => {
    const schema = createBookingSchema();
    await createBookingRequest(
      schema.parse({
        customer_name: "Dawit Tesfaye",
        phone_number: "0916445202",
        event_type: "Wedding",
        requested_services: ["photography"],
        event_date: "2099-10-12",
        event_location: "Dilla, Ethiopia",
        privacy_acknowledged: true,
      })
    );

    const bookings = await listAdminBookings();
    expect(bookings).toHaveLength(1);
    const bookingId = bookings[0].id;

    // Cannot create project before booking is CONFIRMED
    const earlyProject = await createProjectFromBooking(bookingId);
    expect(earlyProject.error).toBeDefined();
    expect(earlyProject.statusCode).toBe(400);

    // Confirm booking + add internal note
    await updateAdminBooking(bookingId, {
      status: "CONFIRMED",
      internal_notes: "Private studio note: VIP client",
    });

    const createdProject = await createProjectFromBooking(bookingId);
    expect(createdProject.project).toBeDefined();
    const project = createdProject.project!;

    // Create private gallery and upload a private deliverable
    const gallery = await getOrCreateGalleryForProject(project.id);
    expect(gallery).not.toBeNull();

    const file = await addDeliverableFile({
      galleryId: gallery!.id,
      fileName: "wedding-01.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("fake-image-bytes"),
      allowPreview: true,
      allowDownload: true,
    });
    expect(file).not.toBeNull();

    // Valid token exposes deliverables but NEVER internal statuses or admin notes
    const deliveryRes = await getDeliveryRoute(
      new NextRequest(`http://localhost:3000/api/delivery/${gallery!.access_token}`),
      { params: Promise.resolve({ token: gallery!.access_token }) }
    );
    expect(deliveryRes.status).toBe(200);
    const deliveryJson = await deliveryRes.json();
    expect(deliveryJson.deliverables).toHaveLength(1);
    expect(deliveryJson.internal_status).toBeUndefined();
    expect(deliveryJson.internal_notes).toBeUndefined();

    // Customer submits revision request
    const rev = await createRevisionRequest({
      token: gallery!.access_token,
      deliverableId: file!.id,
      customerDescription: "Please brighten exposure slightly.",
    });
    expect(rev?.decision).toBe("PENDING");

    let projectsList = await listProjects();
    expect(projectsList[0].internal_status).toBe("REVISION_REQUESTED");

    // Admin accepts revision -> project status moves to REVISION_IN_PROGRESS
    const decided = await updateRevisionDecision(rev!.id, {
      decision: "ACCEPTED",
      admin_notes: "Internal: assign to editor",
      response_details: "Accepted — we will re-export within 24 hours.",
    });
    expect(decided?.decision).toBe("ACCEPTED");

    projectsList = await listProjects();
    expect(projectsList[0].internal_status).toBe("REVISION_IN_PROGRESS");

    // Revoking gallery link immediately blocks access
    await updateGalleryAccess(gallery!.id, { is_active: false });
    const revokedBundle = await getDeliveryBundleByToken(gallery!.access_token);
    expect(revokedBundle.status).toBe("revoked");
  });
});
