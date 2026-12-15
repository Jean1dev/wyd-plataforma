import { NextResponse } from "next/server";
import { assertSameOrigin, requireModerator } from "@/lib/auth/require-moderator";
import { checkClientUpload } from "@/lib/launcher-config";
import { CLIENT_UPLOAD_HEADERS, getClientUploadUrl, LAUNCHER_CLIENT_KEY } from "@/lib/launcher-storage";

async function authorize() {
  const originError = await assertSameOrigin();
  if (originError) return originError;
  const guard = await requireModerator();
  return guard.ok ? null : guard.response;
}

// Returns a presigned PUT URL: the browser sends the ZIP straight to the bucket,
// because a Vercel Function rejects request bodies over ~4.5 MB (issue #32).
export async function POST(request: Request) {
  const denied = await authorize();
  if (denied) return denied;
  const check = checkClientUpload(await request.json().catch(() => null));
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.error === "file_too_large" ? 413 : 400 });
  try {
    const url = await getClientUploadUrl();
    return NextResponse.json({ url, headers: CLIENT_UPLOAD_HEADERS, key: LAUNCHER_CLIENT_KEY }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("launcher upload url", error);
    return NextResponse.json({ error: "storage_unavailable" }, { status: 503 });
  }
}
