import "server-only";

import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { cleanStorageValue } from "./launcher-config";

const bucket = cleanStorageValue(process.env.AWS_S3_BUCKET_NAME) ?? cleanStorageValue(process.env.BUCKET);
const endpoint = cleanStorageValue(process.env.AWS_ENDPOINT_URL) ?? cleanStorageValue(process.env.S3_ENDPOINT);
const region = cleanStorageValue(process.env.AWS_DEFAULT_REGION) ?? cleanStorageValue(process.env.AWS_REGION) ?? "auto";

function storageClient() {
  const accessKeyId = cleanStorageValue(process.env.AWS_ACCESS_KEY_ID);
  const secretAccessKey = cleanStorageValue(process.env.AWS_SECRET_ACCESS_KEY);
  if (!bucket || !endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error("Railway Object Storage não está configurado.");
  }
  return new S3Client({
    region,
    endpoint,
    forcePathStyle: false,
    credentials: { accessKeyId, secretAccessKey },
  });
}

export const LAUNCHER_CLIENT_KEY = "launcher/client/latest.zip";

// Headers the browser must send with the presigned PUT: they are part of the
// signature, so the object keeps the type and cache policy set here.
export const CLIENT_UPLOAD_HEADERS = { "Content-Type": "application/zip", "Cache-Control": "no-cache" } as const;

// Presigned PUT so the moderator's browser uploads the client straight to the
// bucket (issue #32: a Vercel Function rejects bodies over ~4.5 MB with 413).
export async function getClientUploadUrl() {
  const client = storageClient();
  return getSignedUrl(client, new PutObjectCommand({
    Bucket: bucket,
    Key: LAUNCHER_CLIENT_KEY,
    ContentType: CLIENT_UPLOAD_HEADERS["Content-Type"],
    CacheControl: CLIENT_UPLOAD_HEADERS["Cache-Control"],
  }), { expiresIn: 900, signableHeaders: new Set(["content-type", "cache-control"]) });
}

// The client is ~200 MB: hand out a short-lived signed URL so the download goes
// straight to the bucket instead of being piped through a Vercel Function.
export async function getClientDownloadUrl() {
  const client = storageClient();
  await client.send(new HeadObjectCommand({ Bucket: bucket, Key: LAUNCHER_CLIENT_KEY }));
  return getSignedUrl(client, new GetObjectCommand({
    Bucket: bucket,
    Key: LAUNCHER_CLIENT_KEY,
    ResponseContentDisposition: 'attachment; filename="wyd-client.zip"',
  }), { expiresIn: 3600 });
}
