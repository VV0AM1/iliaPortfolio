import { readLetter } from '@/lib/letter';
import { tooMany } from '@/lib/limit';
import { sendLetter } from '@/lib/mail';

export const runtime = 'nodejs';
export const maxDuration = 30;

const say = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const refuse = (status: number, reason: string) => say(status, { ok: false, reason });

/** The visitor's address as the host reports it (Netlify, Vercel or a proxy). */
const visitor = (h: Headers) => h.get('x-nf-client-connection-ip') ?? h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';

/** True when a browser says the request comes from another website. */
function foreign(h: Headers) {
  const origin = h.get('origin'); if (!origin) return false;
  try { return new URL(origin).host !== (h.get('x-forwarded-host') ?? h.get('host')); } catch { return true; }
}

export async function POST(request: Request) {
  const h = request.headers;
  if (foreign(h)) return refuse(403, 'origin');
  if (!h.get('content-type')?.startsWith('application/json')) return refuse(415, 'type');
  if (Number(h.get('content-length')) > 40_000) return refuse(413, 'size');

  let body: unknown;
  try { const raw = await request.text(); if (raw.length > 40_000) return refuse(413, 'size'); body = JSON.parse(raw); } catch { return refuse(400, 'json'); }

  // a field people never see. It is refused, not quietly dropped, so a person caught by it still learns that nothing was sent.
  if ((body as { extra?: unknown } | null)?.extra) return refuse(400, 'refused');

  const { letter, errors } = readLetter(body);
  if (Object.keys(errors).length) return say(422, { ok: false, reason: 'fields', errors });
  if (tooMany(visitor(h))) return refuse(429, 'limit');

  try { await sendLetter(letter); return say(200, { ok: true }); } catch (e) {
    // only the kind of failure is logged, never what the visitor wrote
    const code = (e as { code?: string }).code ?? 'UNKNOWN'; console.error('Contact letter not sent:', code);
    return code === 'NOT_SET_UP' ? refuse(503, 'setup') : refuse(502, 'mail');
  }
}
