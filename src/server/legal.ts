// SERVER ONLY. GET /privacy and GET /terms. TEMPLATES: edit them to match what your app does, and have them reviewed.
// Contact address from SUPPORT_EMAIL (else the /support page).

import { APP } from '../config';
import { escapeHtml, htmlPage, supportMailto } from './html';

type Env = Record<string, string | undefined>;

const UPDATED = 'Effective YYYY-MM-DD';
const page = (title: string, body: string) => htmlPage(title, body, UPDATED);
const name = escapeHtml(APP.name);
const contact = (env: Env) => supportMailto(env) ?? 'our <a href="/support">support page</a>';

export function handlePrivacy(_req: Request, env: Env = process.env): Response {
  return page(
    'Privacy policy',
    `<p>This page explains what ${name} stores about you and how to delete it.</p>
<h2>Your account</h2>
<p>If you create an account we store your email address (or the private relay address Sign in with Apple gives us). We host this with Supabase.</p>
<h2>Sign in with Apple</h2>
<p>If you sign in with Apple, we store the token Apple gives us so that when you delete your account we can also revoke ${name}’s access with Apple. It is deleted with your account.</p>
<h2>Deleting your data</h2>
<p>Me → Delete account removes your account and everything stored with it.</p>
<h2>Contact</h2>
<p>Questions or requests: ${contact(env)}.</p>`,
  );
}

export function handleTerms(_req: Request, env: Env = process.env): Response {
  return page(
    'Terms of use',
    `<p>By using ${name} you agree to these terms.</p>
<h2>Your account</h2>
<p>Keep access to your email or Apple ID secure. Don’t misuse the service.</p>
<h2>Changes</h2>
<p>We may update these terms. If the changes are significant we’ll tell you in the app.</p>
<h2>Contact</h2>
<p>Questions: ${contact(env)}.</p>`,
  );
}
