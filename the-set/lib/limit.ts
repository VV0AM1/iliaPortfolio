/**
 * Counts letters per visitor and in total. The counts live in memory: they start again when the server restarts, and a
 * host that runs several copies counts in each one. Enough against someone holding down a button, not against an attack.
 */
const HOUR = 3_600_000, PER_VISITOR = 5, IN_TOTAL = 60;
const seen = new Map<string, number[]>();

export function tooMany(visitor: string, now = Date.now()) {
  for (const [k, times] of seen) { const fresh = times.filter((t) => now - t < HOUR); if (fresh.length) seen.set(k, fresh); else seen.delete(k); }
  const mine = seen.get(visitor) ?? [], all = [...seen.values()].reduce((n, t) => n + t.length, 0);
  if (mine.length >= PER_VISITOR || all >= IN_TOTAL) return true;
  seen.set(visitor, [...mine, now]); return false;
}
