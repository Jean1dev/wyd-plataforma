import { createHmac, randomBytes } from "node:crypto";

// Assertion the portal attaches to every web-api gRPC call (w2pp-OpenWYD
// webserver/internal/webauth, issue #369). Same token format as the play-code
// assertion, with its own label and secret, so a play-code token never passes
// as a web-api token:
//   base64url(JSON {iat, exp, jti, mth}) "." base64url(HMAC-SHA256(secret, LABEL + payload))
// The token is valid for one call only (jti is single-use) and only for the
// method named in mth, e.g. "/web.v1.NpcAdminService/UpsertNpc".

export const WEB_API_AUTH_LABEL = "wyd-web-api.v1.";
export const WEB_API_AUTH_LIFETIME_SECONDS = 60;
export const MIN_WEB_API_AUTH_SECRET_LENGTH = 32;

export type WebApiClaims = { iat: number; exp: number; jti: string; mth: string };

export function signWebApiAssertion(secret: string, claims: WebApiClaims): string {
  // Fixed key order keeps the payload byte-identical to Go's json.Marshal of Claims.
  const { iat, exp, jti, mth } = claims;
  const payload = Buffer.from(JSON.stringify({ iat, exp, jti, mth })).toString("base64url");
  const mac = createHmac("sha256", secret).update(WEB_API_AUTH_LABEL + payload).digest("base64url");
  return `${payload}.${mac}`;
}

export function issueWebApiAssertion(secret: string, method: string, nowMs = Date.now()): string {
  const iat = Math.floor(nowMs / 1000);
  return signWebApiAssertion(secret, {
    iat,
    exp: iat + WEB_API_AUTH_LIFETIME_SECONDS,
    jti: randomBytes(16).toString("hex"),
    mth: method,
  });
}

// Reads WEB_API_AUTH_SECRET. Unset means the portal sends no assertion (the
// webserver's default -web-auth=off). A secret that is too short is an error,
// so a misconfiguration fails loudly instead of being rejected call by call.
export function webApiAuthSecret(env: Record<string, string | undefined> = process.env): string | undefined {
  const secret = env.WEB_API_AUTH_SECRET;
  if (!secret) return undefined;
  if (secret.length < MIN_WEB_API_AUTH_SECRET_LENGTH) {
    throw new Error(`WEB_API_AUTH_SECRET must have at least ${MIN_WEB_API_AUTH_SECRET_LENGTH} characters`);
  }
  return secret;
}
