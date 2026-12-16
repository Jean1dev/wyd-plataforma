import assert from "node:assert/strict";
import test from "node:test";

import { onlineCard, STALE_AFTER_SECONDS } from "./server-status";

const NOW = 1_800_000_000_000;
const nowSec = NOW / 1000;

test("fresh report shows the count and today's peak", () => {
  assert.deepEqual(onlineCard({ online: 1284, peak_today: 1902, updated_at_unix: String(nowSec - 30) }, NOW), {
    value: "1.284",
    sub: "pico hoje: 1.902",
    live: true,
  });
});

test("peak is never below the current count", () => {
  assert.equal(onlineCard({ online: 5, peak_today: 2, updated_at_unix: nowSec }, NOW).sub, "pico hoje: 5");
});

test("stale, missing or failed report hides the count", () => {
  assert.equal(onlineCard({ online: 9, peak_today: 9, updated_at_unix: String(nowSec - STALE_AFTER_SECONDS - 1) }, NOW).sub, "servidor sem resposta");
  assert.equal(onlineCard({ online: 0, peak_today: 0, updated_at_unix: "0" }, NOW).sub, "sem dados ainda");
  assert.deepEqual(onlineCard(null, NOW), { value: "--", sub: "indisponível", live: false });
});
