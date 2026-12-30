import { readFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import {
  createSignedSupabaseDeliverableUrl,
  getDeliverableForToken,
  getPrivateDeliverablesBaseDir,
} from "@/lib/admin-repository";
import {
  confineLocalPath,
  sanitizeFileName,
  validateExternalDeliverableUrl,
} from "@/lib/supabase-server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ token: string; fileId: string }> }
) {
  const { token, fileId } = await context.params;
  const downloadRequested = request.nextUrl.searchParams.get("download") === "1";

  const deliverable = await getDeliverableForToken(token, fileId);
  if (!deliverable) {
    return NextResponse.json(
      { ok: false, error: "File not found or delivery link is inactive or expired." },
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
    const safeUrl = validateExternalDeliverableUrl(deliverable.external_url);
    if (!safeUrl) {
      return NextResponse.json(
        { ok: false, error: "External deliverable URL is invalid." },
        { status: 400 }
      );
    }
    return NextResponse.redirect(safeUrl);
  }

  if (deliverable.storage_mode === "supabase") {
    const signedUrl = await createSignedSupabaseDeliverableUrl(
      deliverable,
      downloadRequested
    );
    if (!signedUrl) {
      return NextResponse.json(
        { ok: false, error: "Unable to generate secure delivery link." },
        { status: 500 }
      );
    }
    return NextResponse.redirect(signedUrl);
  }

  if (!deliverable.storage_path) {
    return NextResponse.json(
      { ok: false, error: "File storage reference missing." },
      { status: 404 }
    );
  }

  const confinedPath = confineLocalPath(
    getPrivateDeliverablesBaseDir(),
    deliverable.storage_path
  );
  if (!confinedPath) {
    return NextResponse.json(
      { ok: false, error: "Invalid file path." },
      { status: 403 }
    );
  }

  try {
    const fileBuffer = await readFile(confinedPath);
    const safeName = sanitizeFileName(deliverable.file_name).replace(/["\r\n]/g, "_");
    const disposition = downloadRequested
      ? `attachment; filename="${safeName}"`
      : `inline; filename="${safeName}"`;

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": deliverable.mime_type || "application/octet-stream",
        "Content-Disposition": disposition,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Deliverable file could not be read." },
      { status: 404 }
    );
  }
}
