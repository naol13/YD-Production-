import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import {
  addDeliverableFile,
  addExternalDeliverableLink,
} from "@/lib/admin-repository";
import { validateExternalDeliverableUrl } from "@/lib/supabase-server";

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403 }
    );
  }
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
    const replaceDeliverableId = String(
      formData.get("replace_deliverable_id") || ""
    ).trim();
    const revisionId = String(formData.get("revision_id") || "").trim();

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { ok: false, error: "Please choose a valid file to upload." },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "File exceeds the 50 MB direct upload limit. Please attach an external delivery link instead.",
        },
        { status: 413 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    try {
      const deliverable = await addDeliverableFile({
        galleryId,
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        buffer,
        allowPreview,
        allowDownload,
        replaceDeliverableId: replaceDeliverableId || null,
        revisionId: revisionId || null,
      });

      if (!deliverable) {
        return NextResponse.json(
          { ok: false, error: "Delivery gallery not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({ ok: true, deliverable }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        {
          ok: false,
          error: err instanceof Error ? err.message : "Unable to upload deliverable.",
        },
        { status: 500 }
      );
    }
  }

  let body: {
    file_name?: string;
    external_url?: string;
    media_type?: "image" | "video" | "other";
    allow_preview?: boolean;
    allow_download?: boolean;
    replace_deliverable_id?: string | null;
    revision_id?: string | null;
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

  const safeUrl = validateExternalDeliverableUrl(body.external_url);
  if (!safeUrl) {
    return NextResponse.json(
      { ok: false, error: "External URL must be a valid public http/https URL." },
      { status: 400 }
    );
  }

  try {
    const deliverable = await addExternalDeliverableLink({
      galleryId,
      fileName: body.file_name,
      externalUrl: safeUrl,
      mediaType: body.media_type || "image",
      allowPreview: body.allow_preview ?? true,
      allowDownload: body.allow_download ?? true,
      replaceDeliverableId: body.replace_deliverable_id || null,
      revisionId: body.revision_id || null,
    });

    if (!deliverable) {
      return NextResponse.json(
        { ok: false, error: "Delivery gallery not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, deliverable }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Unable to add external link.",
      },
      { status: 500 }
    );
  }
}
