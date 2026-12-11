// SERVER ONLY. Small, framework-free helpers shared by every route (Request -> Response, Workers runtime safe).

/** EAS Hosting (a Cloudflare Worker) allows a limited number of outgoing fetch() calls per request (10 when this
 * was written). Every outgoing fetch bumps this counter so routes can log and budget them. */
export const SUBREQUEST_LIMIT = 10;
export const subrequests = { n: 0 };
export const subrequestsLeft = () => SUBREQUEST_LIMIT - subrequests.n;

/** Constant-time-ish string compare. */
export function sameToken(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** The caller's IP for rate limits: Cloudflare's own header first (clients can't set it on EAS Hosting). */
export function clientIp(req: Request): string {
  return (
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

// Best effort: memory lives per worker isolate, so this caps bursts rather than being a global quota.
// The per-user daily AI quota (database) is the real limit.
const hits = new Map<string, number[]>();

/** Records a hit for `key` unless one of its windows ([ms, max]) is full; returns the seconds to wait when it is. */
export function checkRate(key: string, windows: [number, number][]): number | null {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const keep = Math.max(...windows.map(([ms]) => ms));
  const arr = (hits.get(key) ?? []).filter((t) => now - t < keep);
  for (const [ms, max] of windows) {
    const inWin = arr.filter((t) => now - t < ms);
    if (inWin.length >= max) return Math.ceil((inWin[0] + ms - now) / 1000);
  }
  arr.push(now);
  hits.set(key, arr);
  return null;
}

/** Reads the body up to `max` bytes; null when it's bigger. */
export async function readBody(req: Request, max = 200_000): Promise<string | null> {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > max) return null;
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      try {
        await reader.cancel();
      } catch {}
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) {
    all.set(c, o);
    o += c.byteLength;
  }
  return new TextDecoder().decode(all);
}
