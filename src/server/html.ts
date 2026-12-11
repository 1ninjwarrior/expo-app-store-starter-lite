// SERVER ONLY. The HTML shell for the pages we serve (privacy, terms, support). No DOM in the worker runtime, no deps.

import { APP } from '../config';

// ---------- pages we serve (privacy, terms, support) ----------

export const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** A plain, self-contained page in the app's colors (light + dark). `title` is escaped; `body` is trusted HTML. */
export function htmlPage(title: string, body: string, updated?: string): Response {
  const t = escapeHtml(title);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${t} · ${escapeHtml(APP.name)}</title>
<style>
:root{--bg:#ECF3EE;--card:#fff;--ink:#1B2621;--sub:#475A51;--line:#DCE8E0;--accent:#0E9F6E}
@media (prefers-color-scheme:dark){:root{--bg:#0F1513;--card:#18211D;--ink:#EEF6F1;--sub:#BCCBC3;--line:#26322C;--accent:#3DD39A}}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 -apple-system,system-ui,Segoe UI,Helvetica,Arial,sans-serif}
main{max-width:720px;margin:0 auto;padding:32px 16px 64px}
article{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:28px}
h1{font-size:30px;line-height:1.2;margin:0 0 4px;letter-spacing:-.4px}h2{font-size:19px;margin:28px 0 6px}
p,li{color:var(--sub)}a{color:var(--accent)}.muted{font-size:14px;color:var(--sub);margin:0 0 12px}
</style></head><body><main><article><h1>${t}</h1>${updated ? `<p class="muted">${escapeHtml(updated)}</p>` : ''}${body}</article></main></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}

/** SUPPORT_EMAIL as a mailto link, or null when it isn't set (or doesn't look like an address). */
export function supportMailto(env: Record<string, string | undefined>): string | null {
  const e = env.SUPPORT_EMAIL?.trim() ?? '';
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(e)) return null;
  const s = escapeHtml(e);
  return `<a href="mailto:${s}">${s}</a>`;
}
