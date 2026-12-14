import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { assertSameOrigin } from "@/lib/auth/require-moderator";
import { changePasswordRpc, type ChangePasswordResponse } from "@/lib/web-api/client";

const MIN_PASSWORD_LEN = 4;

const OUTCOME: Record<ChangePasswordResponse["result"], { status: number; error: string }> = {
  CHANGE_PASSWORD_RESULT_OK: { status: 200, error: "" },
  CHANGE_PASSWORD_RESULT_WRONG_PASSWORD: { status: 403, error: "wrong_password" },
  CHANGE_PASSWORD_RESULT_INVALID: { status: 422, error: "invalid_input" },
  CHANGE_PASSWORD_RESULT_NO_ACCOUNT: { status: 401, error: "unauthenticated" },
  CHANGE_PASSWORD_RESULT_BLOCKED: { status: 403, error: "blocked" },
  CHANGE_PASSWORD_RESULT_UNSPECIFIED: { status: 502, error: "service_unavailable" },
};

export async function POST(req: Request) {
  const forbidden = await assertSameOrigin();
  if (forbidden) return forbidden;

  // accountId always comes from the session cookie, never from the body.
  const session = await getSession();
  if (!session.isLoggedIn || !session.accountId) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as {
    current_password?: unknown;
    new_password?: unknown;
  } | null;
  const current = typeof body?.current_password === "string" ? body.current_password : "";
  const next = typeof body?.new_password === "string" ? body.new_password : "";

  if (!current || next.length < MIN_PASSWORD_LEN || next === current) {
    return NextResponse.json({ error: "invalid_input" }, { status: 422 });
  }

  let res;
  try {
    res = await changePasswordRpc({
      account_id: session.accountId,
      current_password: current,
      new_password: next,
    });
  } catch {
    return NextResponse.json({ error: "service_unavailable" }, { status: 502 });
  }

  const outcome = OUTCOME[res.result] ?? OUTCOME.CHANGE_PASSWORD_RESULT_UNSPECIFIED;
  if (outcome.status !== 200) {
    return NextResponse.json({ error: outcome.error }, { status: outcome.status });
  }
  return NextResponse.json({ ok: true });
}
