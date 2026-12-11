// SERVER ONLY. GET /support: the App Store "Support URL". Contact address from SUPPORT_EMAIL.

import { APP } from '../config';
import { htmlPage, supportMailto } from './html';

type Env = Record<string, string | undefined>;

export function handleSupport(_req: Request, env: Env = process.env): Response {
  const mail = supportMailto(env);
  return htmlPage(
    `${APP.name} support`,
    `<p>${mail ? `Email us at ${mail}.` : 'Email support is being set up.'}</p>
<h2>Deleting your account</h2>
<p>Open Me → Delete account. This removes your account and everything stored with it.</p>
<h2>More</h2>
<p><a href="/privacy">Privacy policy</a> · <a href="/terms">Terms of use</a></p>`,
  );
}
