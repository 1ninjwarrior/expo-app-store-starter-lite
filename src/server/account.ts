// SERVER ONLY. Account routes the app calls with the user's Supabase session (Authorization: Bearer …):
//   POST /api/apple-token     { authorizationCode } -> trade Sign in with Apple's one-time code for a refresh token
//                             and keep it (public.apple_tokens), so deleting the account can revoke it with Apple.
//   POST /api/delete-account  -> revoke that token with Apple (best effort), then delete the auth user; every table
//                             cascades from auth.users.
// Apple's client secret is an ES256 JWT signed here with the .p8 key (crypto.subtle only, Workers runtime).
// Never throws: errors come back as { error, message }. At most 4 subrequests each.

import { API_TOKEN_HEADER } from '../shared/api';
import { checkRate, clientIp, readBody, sameToken, subrequests } from './http';

type Env = Record<string, string | undefined>;

const bearer = (req: Request) => /^Bearer\s+(.+)$/i.exec(req.headers.get('authorization') ?? '')?.[1]?.trim() ?? '';

/** Headers for a server-side (secret key) call. A legacy service_role key is a JWT and also goes as the bearer;
 * new sb_secret_… keys go in `apikey` only. */
function secretHeaders(env: Env): Record<string, string> {
  const key = env.SUPABASE_SECRET_KEY ?? '';
  return { apikey: key, ...(key.startsWith('eyJ') ? { authorization: `Bearer ${key}` } : {}), 'content-type': 'application/json' };
}

type AccountErrorCode = 'bad_request' | 'unauthorized' | 'rate_limited' | 'server';
const STATUS: Record<AccountErrorCode, number> = { bad_request: 400, unauthorized: 401, rate_limited: 429, server: 500 };
const fail = (error: AccountErrorCode, message: string) => Response.json({ error, message }, { status: STATUS[error], headers: { 'cache-control': 'no-store' } });
const ok = (extra: Record<string, unknown> = {}) => Response.json({ ok: true, ...extra }, { headers: { 'cache-control': 'no-store' } });

const WINDOWS: [number, number][] = [
  [10 * 60_000, 10],
  [24 * 3600_000, 40],
];

const DELETE_FAILED = 'Couldn’t delete your account. Try again.';

// ---------- helpers ----------

async function timedFetch(url: string, init: RequestInit, ms = 8000): Promise<Response | null> {
  subrequests.n++;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctl.signal });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The user's id from their access token (GET /auth/v1/user), or null when the session isn't valid. */
async function verifyUser(req: Request, env: Env): Promise<{ id: string } | 'unauthorized' | 'server'> {
  const token = bearer(req);
  if (!token) return 'unauthorized';
  const res = await timedFetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY ?? '', authorization: `Bearer ${token}` } });
  if (!res) return 'server';
  if (res.status === 401 || res.status === 403) return 'unauthorized';
  if (!res.ok) {
    console.warn('[account] auth user status', res.status);
    return 'server';
  }
  const j = (await res.json().catch(() => null)) as { id?: unknown } | null;
  return typeof j?.id === 'string' && j.id ? { id: j.id } : 'unauthorized';
}

/** Shared checks: method, app token, rate limit, Supabase configured, signed-in user. */
async function gate(req: Request, env: Env, tag: string): Promise<{ uid: string } | Response> {
  if (req.method !== 'POST') return fail('bad_request', 'Use POST.');
  const expected = env.APP_API_TOKEN ?? '';
  if (!expected || !env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    console.warn(`[${tag}] not configured`);
    return fail('server', 'Accounts aren’t set up on this server yet.');
  }
  if (!sameToken(req.headers.get(API_TOKEN_HEADER) ?? '', expected)) return fail('unauthorized', 'Not allowed.');
  if (checkRate(`${tag}:${clientIp(req)}`, WINDOWS)) return fail('rate_limited', 'Too many tries. Try again in a few minutes.');
  subrequests.n = 0;
  const user = await verifyUser(req, env);
  if (user === 'unauthorized') return fail('unauthorized', 'Your session expired. Sign in again.');
  if (user === 'server') return fail('server', 'Couldn’t check your account. Try again in a moment.');
  return { uid: user.id };
}

// ---------- Apple client secret (ES256 JWT) ----------

const enc = new TextEncoder();
function b64u(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

type AppleEnv = { key: string; keyId: string; teamId: string; clientId: string };

export function appleConfig(env: Env): AppleEnv | null {
  const key = env.APPLE_SIGNIN_KEY?.trim();
  const keyId = env.APPLE_KEY_ID?.trim();
  const teamId = env.APPLE_TEAM_ID?.trim();
  const clientId = env.APPLE_CLIENT_ID?.trim();
  return key && keyId && teamId && clientId ? { key, keyId, teamId, clientId } : null;
}

/** PEM (.p8, PKCS#8) -> DER bytes. Tolerates literal "\n" sequences from env vars. */
export function pemToDer(pem: string): Uint8Array<ArrayBuffer> {
  const b64 = pem
    .replace(/\\n/g, '\n')
    .replace(/-----(BEGIN|END)[^-]*-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** The client_secret Apple's token/revoke endpoints want: ES256, valid 5 minutes. crypto.subtle's ECDSA signature is
 * already raw r||s (the JOSE format), so it goes in as-is. */
export async function appleClientSecret(a: AppleEnv, now = Date.now()): Promise<string> {
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(a.key), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const iat = Math.floor(now / 1000);
  const header = b64u(enc.encode(JSON.stringify({ alg: 'ES256', kid: a.keyId })));
  const claims = b64u(enc.encode(JSON.stringify({ iss: a.teamId, iat, exp: iat + 300, aud: 'https://appleid.apple.com', sub: a.clientId })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${header}.${claims}`)));
  return `${header}.${claims}.${b64u(sig)}`;
}

const form = (o: Record<string, string>) => new URLSearchParams(o).toString();

// ---------- POST /api/apple-token ----------

export async function handleAppleToken(req: Request, env: Env = process.env): Promise<Response> {
  try {
    const g = await gate(req, env, 'apple-token');
    if (g instanceof Response) return g;
    const raw = await readBody(req, 8_000);
    let body: { authorizationCode?: unknown } = {};
    try {
      body = JSON.parse(raw || '{}');
    } catch {
      return fail('bad_request', 'Bad request.');
    }
    const code = typeof body.authorizationCode === 'string' ? body.authorizationCode.trim() : '';
    if (!code || code.length > 2000) return fail('bad_request', 'Missing the Apple sign-in code.');
    const apple = appleConfig(env);
    if (!apple) return ok({ skipped: true });

    const res = await timedFetch('https://appleid.apple.com/auth/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form({ client_id: apple.clientId, client_secret: await appleClientSecret(apple), code, grant_type: 'authorization_code' }),
    });
    const j = res ? ((await res.json().catch(() => null)) as { refresh_token?: unknown; error?: unknown } | null) : null;
    const refresh = typeof j?.refresh_token === 'string' ? j.refresh_token : '';
    if (!res?.ok || !refresh) {
      console.warn('[apple-token] apple token status', res?.status ?? 0, typeof j?.error === 'string' ? j.error : '');
      return fail(res && res.status >= 400 && res.status < 500 ? 'bad_request' : 'server', 'Couldn’t finish linking your Apple ID. Try again.');
    }
    const saved = await timedFetch(`${env.SUPABASE_URL}/rest/v1/apple_tokens?on_conflict=user_id`, {
      method: 'POST',
      headers: { ...secretHeaders(env), prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: g.uid, refresh_token: refresh, updated_at: new Date().toISOString() }),
    });
    if (!saved?.ok) {
      console.warn('[apple-token] save status', saved?.status ?? 0);
      return fail('server', 'Couldn’t finish linking your Apple ID. Try again.');
    }
    return ok();
  } catch (e) {
    console.warn('[apple-token] error', e instanceof Error ? e.message.slice(0, 200) : 'unknown');
    return fail('server', 'Couldn’t finish linking your Apple ID. Try again.');
  }
}

// ---------- POST /api/delete-account ----------

/** Best effort: revoke the stored Sign in with Apple token. Failures are logged and ignored (the account still goes). */
async function revokeApple(env: Env, uid: string): Promise<void> {
  const apple = appleConfig(env);
  if (!apple) return;
  try {
    const res = await timedFetch(`${env.SUPABASE_URL}/rest/v1/apple_tokens?user_id=eq.${encodeURIComponent(uid)}&select=refresh_token`, { headers: secretHeaders(env) });
    if (!res?.ok) {
      console.warn('[delete-account] apple token lookup status', res?.status ?? 0);
      return;
    }
    const rows = (await res.json().catch(() => [])) as { refresh_token?: string }[];
    const token = Array.isArray(rows) ? rows[0]?.refresh_token : undefined;
    if (!token) return;
    const rev = await timedFetch('https://appleid.apple.com/auth/revoke', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form({ client_id: apple.clientId, client_secret: await appleClientSecret(apple), token, token_type_hint: 'refresh_token' }),
    });
    if (!rev?.ok) console.warn('[delete-account] apple revoke status', rev?.status ?? 0);
  } catch (e) {
    console.warn('[delete-account] apple revoke error', e instanceof Error ? e.message.slice(0, 200) : 'unknown');
  }
}

export async function handleDeleteAccount(req: Request, env: Env = process.env): Promise<Response> {
  try {
    const g = await gate(req, env, 'delete-account');
    if (g instanceof Response) return g;
    await revokeApple(env, g.uid);
    const res = await timedFetch(`${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(g.uid)}`, { method: 'DELETE', headers: secretHeaders(env) });
    if (!res?.ok && res?.status !== 404) {
      console.warn('[delete-account] delete status', res?.status ?? 0);
      return fail('server', DELETE_FAILED);
    }
    console.log('[delete-account]', JSON.stringify({ ok: true, sub: subrequests.n }));
    return ok();
  } catch (e) {
    console.warn('[delete-account] error', e instanceof Error ? e.message.slice(0, 200) : 'unknown');
    return fail('server', DELETE_FAILED);
  }
}
