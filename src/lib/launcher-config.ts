export function cleanStorageValue(value: string | undefined): string | undefined {
  return value?.replace(/\uFEFF/g, "").trim() || undefined;
}

// The launcher client is uploaded straight to the bucket with a presigned PUT
// (issue #32): a Vercel Function accepts at most ~4.5 MB of request body.
export const MAX_CLIENT_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024;

export type ClientUploadCheck = { ok: true; size: number } | { ok: false; error: "zip_required" | "file_too_large" | "invalid_size" };

export function checkClientUpload(body: unknown): ClientUploadCheck {
  const data = body as { size?: unknown; contentType?: unknown } | null;
  if (typeof data?.contentType !== "string" || !data.contentType.toLowerCase().startsWith("application/zip")) {
    return { ok: false, error: "zip_required" };
  }
  const size = data.size;
  if (typeof size !== "number" || !Number.isSafeInteger(size) || size <= 0) return { ok: false, error: "invalid_size" };
  if (size > MAX_CLIENT_UPLOAD_BYTES) return { ok: false, error: "file_too_large" };
  return { ok: true, size };
}

export function clientDownloadStatus(error: unknown): 404 | 503 {
  return error instanceof Error && (error.name === "NoSuchKey" || error.name === "NotFound") ? 404 : 503;
}

export function launcherAssetUrl(release: unknown): string {
  const data = release as { draft?: boolean; prerelease?: boolean; assets?: { name: string; browser_download_url: string; size: number }[] };
  if (data?.draft || data?.prerelease) throw new Error("No stable launcher release");
  const asset = data?.assets?.find((item) => /^WYD-Kersef-Launcher-Setup-\d+\.\d+\.\d+\.exe$/.test(item.name) && item.size > 0);
  if (!asset) throw new Error("Launcher installer missing");
  const url = new URL(asset.browser_download_url);
  if (url.origin !== "https://github.com" || !url.pathname.startsWith("/Jean1dev/wyd-plataforma/releases/download/")) throw new Error("Invalid installer URL");
  return url.href;
}
