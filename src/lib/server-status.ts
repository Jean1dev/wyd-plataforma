// What the dashboard's "Jogadores Online" card shows (issue #40). The game
// server reports the count about once a minute; a report older than
// STALE_AFTER_SECONDS means it stopped reporting, so the count is not shown.

export const STALE_AFTER_SECONDS = 180;

export type ServerStatusInput = {
  online: number;
  peak_today: number;
  updated_at_unix: string | number;
};

export type OnlineCard = { value: string; sub: string; live: boolean };

const count = new Intl.NumberFormat("pt-BR");

export function onlineCard(status: ServerStatusInput | null, nowMs = Date.now()): OnlineCard {
  if (!status) return { value: "--", sub: "indisponível", live: false };
  const updated = Number(status.updated_at_unix);
  if (!Number.isFinite(updated) || updated <= 0) return { value: "--", sub: "sem dados ainda", live: false };
  if (nowMs / 1000 - updated > STALE_AFTER_SECONDS) return { value: "--", sub: "servidor sem resposta", live: false };
  const online = Math.max(0, status.online);
  const peak = Math.max(online, status.peak_today);
  return { value: count.format(online), sub: `pico hoje: ${count.format(peak)}`, live: true };
}
