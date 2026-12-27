import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import {
  addDeliverableFile,
  addExternalDeliverableLink,
} from "@/lib/admin-repository";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { id: galleryId } = await context.params;
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const file = formData.get("file");
    const allowPreview = formData.get("allow_preview") !== "false";
    const allowDownload = formData.get("allow_download") !== "false";

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { ok: false, error: "Please choose a valid file to upload." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const deliverable = await addDeliverableFile({
      galleryId,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      buffer,
      allowPreview,
      allowDownload,
    });

    if (!deliverable) {
      return NextResponse.json(
        { ok: false, error: "Delivery gallery not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, deliverable }, { status: 201 });
  }

  let body: {
    file_name?: string;
    external_url?: string;
    media_type?: "image" | "video" | "other";
    allow_preview?: boolean;
    allow_download?: boolean;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  if (!body.file_name?.trim() || !body.external_url?.trim()) {
    return NextResponse.json(
      { ok: false, error: "File name and external URL are required." },
      { status: 400 }
    );
  }

  try {
    const parsedUrl = new URL(body.external_url.trim());
    if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
      throw new Error("Invalid protocol");
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "External URL must be a valid http/https URL." },
      { status: 400 }
    );
  }

  const deliverable = await addExternalDeliverableLink({
    galleryId,
    fileName: body.file_name,
    externalUrl: body.external_url,
    mediaType: body.media_type || "image",
    allowPreview: body.allow_preview ?? true,
    allowDownload: body.allow_download ?? true,
  });

  if (!deliverable) {
    return NextResponse.json(
      { ok: false, error: "Delivery gallery not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, deliverable }, { status: 201 });
}
