import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, verifySameOriginRequest } from "@/lib/admin-auth";
import {
  MAX_PORTFOLIO_UPLOAD_BYTES,
  PORTFOLIO_MEDIA_DIR,
  PORTFOLIO_MEDIA_STORAGE_PREFIX,
  resolvePortfolioUploadType,
} from "@/lib/portfolio-media";
import {
  confineLocalPath,
  getBackendMode,
  getSupabaseAdminClient,
  PRIVATE_DELIVERABLES_BUCKET,
} from "@/lib/supabase-server";

export async function POST(request: NextRequest) {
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

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json(
      { ok: false, error: "Expected multipart file upload." },
      { status: 400 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Could not read uploaded file." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { ok: false, error: "Please select a photo or video file to upload." },
      { status: 400 }
    );
  }

  if (file.size > MAX_PORTFOLIO_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        error: "File exceeds the 50 MB limit. Compress the file or use an external link.",
      },
      { status: 413 }
    );
  }

  const mediaInfo = resolvePortfolioUploadType(file.name, file.type);
  if (!mediaInfo) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Unsupported file format. Please upload JPG, PNG, WebP, GIF, MP4, WebM, MOV, or M4V.",
      },
      { status: 400 }
    );
  }

  const filename = `${Date.now().toString(36)}-${crypto.randomBytes(8).toString("hex")}${mediaInfo.ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  try {
    if (getBackendMode() === "supabase") {
      const supabase = getSupabaseAdminClient();
      const storageKey = `${PORTFOLIO_MEDIA_STORAGE_PREFIX}/${filename}`;
      const { error } = await supabase.storage
        .from(PRIVATE_DELIVERABLES_BUCKET)
        .upload(storageKey, buffer, {
          contentType: mediaInfo.mimeType,
          upsert: false,
        });

      if (error) {
        return NextResponse.json(
          { ok: false, error: `Storage upload failed: ${error.message}` },
          { status: 500 }
        );
      }
    } else {
      await fs.mkdir(PORTFOLIO_MEDIA_DIR, { recursive: true });
      const targetPath = confineLocalPath(
        PORTFOLIO_MEDIA_DIR,
        path.join(PORTFOLIO_MEDIA_DIR, filename)
      );
      if (!targetPath) {
        return NextResponse.json(
          { ok: false, error: "Invalid upload path." },
          { status: 400 }
        );
      }
      await fs.writeFile(targetPath, buffer);
    }

    return NextResponse.json(
      {
        ok: true,
        mediaUrl: `/api/portfolio-media/${filename}`,
        mediaType: mediaInfo.mediaType,
        fileName: file.name,
        sizeBytes: file.size,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Unable to save uploaded media.",
      },
      { status: 500 }
    );
  }
}
