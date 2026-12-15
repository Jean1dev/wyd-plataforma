import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";

import { issueWebApiAssertion, signWebApiAssertion, WEB_API_AUTH_LABEL, webApiAuthSecret } from "./web-api-auth";

const SECRET = "0123456789abcdef0123456789abcdef";

test("matches the Go vector (webauth.Sign)", () => {
  const token = signWebApiAssertion(SECRET, {
    iat: 1700000000,
    exp: 1700000060,
    jti: "00112233445566778899aabbccddeeff",
    mth: "/web.v1.NpcAdminService/UpsertNpc",
  });
  assert.equal(
    token,
    "eyJpYXQiOjE3MDAwMDAwMDAsImV4cCI6MTcwMDAwMDA2MCwianRpIjoiMDAxMTIyMzM0NDU1NjY3Nzg4OTlhYWJiY2NkZGVlZmYiLCJtdGgiOiIvd2ViLnYxLk5wY0FkbWluU2VydmljZS9VcHNlcnROcGMifQ.W_o9pLPqcalA14-cjQsY67dIlni5fxC6LcETfeBEcBo",
  );
});

test("issue: 60 s lifetime, fresh jti, method bound, valid MAC", () => {
  const a = issueWebApiAssertion(SECRET, "/web.v1.RankingWebService/Top", 1700000000500);
  const b = issueWebApiAssertion(SECRET, "/web.v1.RankingWebService/Top", 1700000000500);
  const [payload, mac] = a.split(".");
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  assert.deepEqual(Object.keys(claims), ["iat", "exp", "jti", "mth"]);
  assert.equal(claims.iat, 1700000000);
  assert.equal(claims.exp, 1700000060);
  assert.equal(claims.mth, "/web.v1.RankingWebService/Top");
  assert.match(claims.jti, /^[0-9a-f]{32}$/);
  assert.equal(mac, createHmac("sha256", SECRET).update(WEB_API_AUTH_LABEL + payload).digest("base64url"));
  assert.notEqual(a, b);
});

test("secret: unset disables, short throws", () => {
  assert.equal(webApiAuthSecret({}), undefined);
  assert.equal(webApiAuthSecret({ WEB_API_AUTH_SECRET: SECRET }), SECRET);
  assert.throws(() => webApiAuthSecret({ WEB_API_AUTH_SECRET: "short" }), /at least 32/);
});
