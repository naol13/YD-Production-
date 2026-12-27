import { NextRequest, NextResponse } from "next/server";
import { getDeliveryBundleByToken } from "@/lib/admin-repository";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const bundle = await getDeliveryBundleByToken(token);

  if (bundle.status !== "valid") {
    return NextResponse.json(
      { ok: false, status: bundle.status },
      { status: bundle.status === "not_found" ? 404 : 403 }
    );
  }

  // Strip internal storage_path before returning to client
  const safeDeliverables = (bundle.deliverables || []).map((d) => ({
    id: d.id,
    file_name: d.file_name,
    mime_type: d.mime_type,
    media_type: d.media_type,
    storage_mode: d.storage_mode,
    external_url: d.allow_preview || d.allow_download ? d.external_url : null,
    file_size_bytes: d.file_size_bytes,
    allow_preview: d.allow_preview,
    allow_download: d.allow_download,
    version: d.version,
    created_at: d.created_at,
  }));

  return NextResponse.json({
    ok: true,
    projectTitle: bundle.projectTitle,
    eventType: bundle.eventType,
    eventDate: bundle.eventDate,
    deliveredAt: bundle.gallery?.delivered_at || null,
    deliverables: safeDeliverables,
    revisions: bundle.revisions || [],
  });
}
