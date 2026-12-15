import assert from "node:assert/strict";
import test from "node:test";
import { checkClientUpload, cleanStorageValue, clientDownloadStatus, launcherAssetUrl, MAX_CLIENT_UPLOAD_BYTES } from "./launcher-config";

test("storage configuration accepts BOM and surrounding whitespace", () => {
  assert.equal(cleanStorageValue("\uFEFFauto\r\n"), "auto");
  assert.equal(cleanStorageValue(" \uFEFF "), undefined);
  assert.equal(cleanStorageValue(undefined), undefined);
});

test("only a missing client object is a 404", () => {
  for (const name of ["NoSuchKey", "NotFound"]) {
    assert.equal(clientDownloadStatus(Object.assign(new Error(), { name })), 404);
  }
  for (const name of ["AccessDenied", "InvalidRegion", "NoSuchBucket", "TimeoutError"]) {
    assert.equal(clientDownloadStatus(Object.assign(new Error(), { name })), 503);
  }
});

test("release download selects executable, excluding update metadata", () => {
  const url = "https://github.com/Jean1dev/wyd-plataforma/releases/download/v1.0.3/WYD-Kersef-Launcher-Setup-1.0.3.exe";
  const asset = { name: "WYD-Kersef-Launcher-Setup-1.0.3.exe", browser_download_url: url, size: 123 };
  assert.equal(launcherAssetUrl({ assets: [{ ...asset, name: asset.name + ".blockmap" }, asset] }), url);
  for (const release of [{ assets: [] }, { prerelease: true, assets: [asset] }, { assets: [{ ...asset, size: 0 }] }, { assets: [{ ...asset, browser_download_url: "https://example.com/file.exe" }] }]) {
    assert.throws(() => launcherAssetUrl(release));
  }
});

test("client upload accepts a zip up to 2 GB and rejects the rest", () => {
  assert.deepEqual(checkClientUpload({ size: 200 * 1024 * 1024, contentType: "application/zip" }), { ok: true, size: 200 * 1024 * 1024 });
  assert.deepEqual(checkClientUpload({ size: MAX_CLIENT_UPLOAD_BYTES, contentType: "Application/Zip" }), { ok: true, size: MAX_CLIENT_UPLOAD_BYTES });
  assert.deepEqual(checkClientUpload({ size: MAX_CLIENT_UPLOAD_BYTES + 1, contentType: "application/zip" }), { ok: false, error: "file_too_large" });
  assert.deepEqual(checkClientUpload({ size: 10, contentType: "text/plain" }), { ok: false, error: "zip_required" });
  for (const size of [0, -1, 1.5, "10", undefined]) {
    assert.deepEqual(checkClientUpload({ size, contentType: "application/zip" }), { ok: false, error: "invalid_size" });
  }
  assert.deepEqual(checkClientUpload(null), { ok: false, error: "zip_required" });
});
