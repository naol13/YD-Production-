import { readFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { getDeliverableForToken } from "@/lib/admin-repository";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string; fileId: string }> }
) {
  const { token, fileId } = await context.params;
  const downloadRequested = request.nextUrl.searchParams.get("download") === "1";

  const deliverable = await getDeliverableForToken(token, fileId);
  if (!deliverable) {
    return NextResponse.json(
      { ok: false, error: "File not found or delivery link is inactive." },
      { status: 404 }
    );
  }

  if (downloadRequested && !deliverable.allow_download) {
    return NextResponse.json(
      { ok: false, error: "Download is not enabled for this file." },
      { status: 403 }
    );
  }

  if (!downloadRequested && !deliverable.allow_preview) {
    return NextResponse.json(
      { ok: false, error: "Preview is not enabled for this file." },
      { status: 403 }
    );
  }

  if (deliverable.storage_mode === "external" && deliverable.external_url) {
    return NextResponse.redirect(deliverable.external_url);
  }

  if (!deliverable.storage_path) {
    return NextResponse.json(
      { ok: false, error: "File storage reference missing." },
      { status: 404 }
    );
  }

  try {
    const fileBuffer = await readFile(deliverable.storage_path);
    const disposition = downloadRequested
      ? `attachment; filename="${deliverable.file_name}"`
      : `inline; filename="${deliverable.file_name}"`;

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": deliverable.mime_type || "application/octet-stream",
        "Content-Disposition": disposition,
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Deliverable file could not be read." },
      { status: 404 }
    );
  }
}
