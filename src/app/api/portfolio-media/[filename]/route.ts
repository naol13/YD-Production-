import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  PORTFOLIO_MEDIA_DIR,
  PORTFOLIO_MEDIA_STORAGE_PREFIX,
  resolvePortfolioMediaByFilename,
} from "@/lib/portfolio-media";
import {
  confineLocalPath,
  getBackendMode,
  getSupabaseAdminClient,
  PRIVATE_DELIVERABLES_BUCKET,
} from "@/lib/supabase-server";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const mediaInfo = resolvePortfolioMediaByFilename(filename);
  if (!mediaInfo) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  if (getBackendMode() === "supabase") {
    try {
      const supabase = getSupabaseAdminClient();
      const storageKey = `${PORTFOLIO_MEDIA_STORAGE_PREFIX}/${filename}`;
      const { data, error } = await supabase.storage
        .from(PRIVATE_DELIVERABLES_BUCKET)
        .createSignedUrl(storageKey, 3600);

      if (error || !data?.signedUrl) {
        return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
      }
      return NextResponse.redirect(data.signedUrl, { status: 307 });
    } catch {
      return NextResponse.json({ ok: false, error: "Unavailable" }, { status: 500 });
    }
  }

  const targetPath = confineLocalPath(
    PORTFOLIO_MEDIA_DIR,
    path.join(PORTFOLIO_MEDIA_DIR, filename)
  );
  if (!targetPath) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  let stat: Awaited<ReturnType<typeof fs.stat>>;
  try {
    stat = await fs.stat(targetPath);
  } catch {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const totalSize = stat.size;
  const rangeHeader = request.headers.get("range");

  const baseHeaders: Record<string, string> = {
    "Content-Type": mediaInfo.mimeType,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  if (rangeHeader) {
    const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: { ...baseHeaders, "Content-Range": `bytes */${totalSize}` },
      });
    }

    const start = match[1] ? Number.parseInt(match[1], 10) : 0;
    const end = match[2] ? Number.parseInt(match[2], 10) : totalSize - 1;

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end < start ||
      start >= totalSize
    ) {
      return new NextResponse(null, {
        status: 416,
        headers: { ...baseHeaders, "Content-Range": `bytes */${totalSize}` },
      });
    }

    const clampedEnd = Math.min(end, totalSize - 1);
    const chunkLength = clampedEnd - start + 1;
    const handle = await fs.open(targetPath, "r");
    try {
      const buffer = Buffer.alloc(chunkLength);
      await handle.read(buffer, 0, chunkLength, start);
      return new NextResponse(buffer, {
        status: 206,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${clampedEnd}/${totalSize}`,
          "Content-Length": String(chunkLength),
        },
      });
    } finally {
      await handle.close();
    }
  }

  const fileBuffer = await fs.readFile(targetPath);
  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      ...baseHeaders,
      "Content-Length": String(totalSize),
    },
  });
}
