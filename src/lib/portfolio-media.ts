import path from "node:path";

export const PORTFOLIO_MEDIA_DIR = path.join(process.cwd(), ".data", "portfolio-media");
export const PORTFOLIO_MEDIA_STORAGE_PREFIX = "portfolio-media";
export const MAX_PORTFOLIO_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB

export interface PortfolioMediaTypeInfo {
  ext: string;
  mimeType: string;
  mediaType: "image" | "video";
}

const EXT_MAP: Record<string, PortfolioMediaTypeInfo> = {
  ".jpg": { ext: ".jpg", mimeType: "image/jpeg", mediaType: "image" },
  ".jpeg": { ext: ".jpeg", mimeType: "image/jpeg", mediaType: "image" },
  ".png": { ext: ".png", mimeType: "image/png", mediaType: "image" },
  ".webp": { ext: ".webp", mimeType: "image/webp", mediaType: "image" },
  ".gif": { ext: ".gif", mimeType: "image/gif", mediaType: "image" },
  ".mp4": { ext: ".mp4", mimeType: "video/mp4", mediaType: "video" },
  ".webm": { ext: ".webm", mimeType: "video/webm", mediaType: "video" },
  ".mov": { ext: ".mov", mimeType: "video/quicktime", mediaType: "video" },
  ".m4v": { ext: ".m4v", mimeType: "video/mp4", mediaType: "video" },
};

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/x-m4v": ".m4v",
};

const SAFE_FILENAME_RE = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif|mp4|webm|mov|m4v)$/;

export function isValidPortfolioMediaFilename(name: string): boolean {
  return SAFE_FILENAME_RE.test(name);
}

export function resolvePortfolioMediaByFilename(
  name: string
): PortfolioMediaTypeInfo | null {
  if (!isValidPortfolioMediaFilename(name)) return null;
  const ext = path.extname(name).toLowerCase();
  return EXT_MAP[ext] || null;
}

export function resolvePortfolioUploadType(
  fileName: string,
  mimeType: string
): PortfolioMediaTypeInfo | null {
  const normalizedMime = (mimeType || "").toLowerCase().split(";")[0].trim();
  const extFromName = path.extname(fileName || "").toLowerCase();

  if (extFromName && EXT_MAP[extFromName]) {
    const info = EXT_MAP[extFromName];
    // Reject mismatched dangerous MIME types when browser reports one
    if (
      normalizedMime &&
      normalizedMime !== "application/octet-stream" &&
      !normalizedMime.startsWith(`${info.mediaType}/`)
    ) {
      return null;
    }
    return info;
  }

  const mappedExt = MIME_TO_EXT[normalizedMime];
  if (mappedExt && EXT_MAP[mappedExt]) {
    return EXT_MAP[mappedExt];
  }

  return null;
}

export function formatTitleFromFilename(fileName: string): string {
  const base = path.basename(fileName || "", path.extname(fileName || ""));
  const cleaned = base
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}
