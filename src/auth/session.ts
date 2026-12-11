// Signed-in state + everything that changes it. Accounts are optional (the app is local-first);
// add whatever your app needs them for.

import type { Session } from '@supabase/supabase-js';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import { create } from 'zustand';
import { accountsEnabled, supabase } from './supabase';

type AuthState = {
  ready: boolean;
  session: Session | null;
};

export const useAuth = create<AuthState>(() => ({ ready: !accountsEnabled, session: null }));

type AuthListener = (s: Session | null, prev: Session | null, restored: boolean) => void;
const listeners = new Set<AuthListener>();
/** Called on every sign-in / sign-out (hook billing, sync etc. in here). `restored`: the saved session, at launch. */
export function onAuthChange(fn: AuthListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

let started = false;
/** Once, at launch. */
export function initAuth() {
  if (started || !accountsEnabled) return;
  started = true;
  supabase.auth.getSession().then(({ data }) => {
    useAuth.setState({ ready: true, session: data.session });
    if (data.session) listeners.forEach((l) => l(data.session, null, true));
  });
  supabase.auth.onAuthStateChange((event, session) => {
    const prev = useAuth.getState().session;
    useAuth.setState({ session, ready: true });
    if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
      if ((prev?.user.id ?? null) !== (session?.user.id ?? null)) listeners.forEach((l) => l(session, prev, false));
    }
  });
}

export const currentUserId = () => useAuth.getState().session?.user.id ?? null;
export const accessToken = () => useAuth.getState().session?.access_token ?? null;

/** The link in the email brings you back here (<scheme>://auth, or exp://…/--/auth inside Expo Go). */
export const authRedirectUrl = () => Linking.createURL('auth');

export async function sendEmailSignIn(email: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: authRedirectUrl(), shouldCreateUser: true } });
  if (!error) return null;
  const wait = /after (\d+) seconds?/i.exec(error.message)?.[1];
  if (wait) return `Wait ${wait} seconds before asking for another code.`;
  if (/rate limit|too many/i.test(error.message)) return 'Too many emails just now. Wait a minute and try again.';
  if (/not authorized|invalid/i.test(error.message)) return 'That email address can’t receive sign-in emails yet.';
  return error.message;
}

/** The 6-digit code from the email (once a custom email template is on; the link works either way). */
export async function verifyEmailCode(email: string, code: string): Promise<string | null> {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  return error ? (/expired|invalid/i.test(error.message) ? 'That code is wrong or expired. Check the newest email, or tap Resend.' : error.message) : null;
}

/** <scheme>://auth?code=… (PKCE) or …#error_description=… */
export async function completeAuthRedirect(url: string): Promise<string | null> {
  const parsed = Linking.parse(url);
  const q = parsed.queryParams ?? {};
  const hashErr = /error_description=([^&]+)/.exec(url)?.[1];
  const err = (q.error_description as string | undefined) ?? (hashErr ? decodeURIComponent(hashErr.replace(/\+/g, ' ')) : undefined);
  if (err) return err;
  const code = typeof q.code === 'string' ? q.code : null;
  if (!code) return 'That sign-in link is incomplete. Try sending a new one.';
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  return error ? (/verifier/i.test(error.message) ? 'Open the link on the same phone you asked for it on.' : error.message) : null;
}

export async function appleSignInAvailable(): Promise<boolean> {
  return accountsEnabled && (await AppleAuthentication.isAvailableAsync().catch(() => false));
}

/** Native Sign in with Apple -> Supabase session. null = signed in; 'cancelled' = user backed out. */
export async function signInWithApple(): Promise<string | null> {
  const rawNonce = Crypto.randomUUID();
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  let cred: AppleAuthentication.AppleAuthenticationCredential;
  try {
    cred = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    });
  } catch (e) {
    return (e as { code?: string }).code === 'ERR_REQUEST_CANCELED' ? 'cancelled' : 'Sign in with Apple didn’t work. Try again.';
  }
  if (!cred.identityToken) return 'Apple didn’t send a sign-in token. Try again.';
  const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: cred.identityToken, nonce: rawNonce });
  if (error) return error.message;
  // the server keeps Apple's refresh token so deleting the account can revoke it (App Store rule): never blocks sign-in
  if (cred.authorizationCode) void sendAppleAuthorizationCode(cred.authorizationCode);
  // Apple only shares the name the very first time: keep it.
  const name = [cred.fullName?.givenName, cred.fullName?.familyName].filter(Boolean).join(' ');
  if (name && data.user) await supabase.from('profiles').update({ display_name: name, updated_at: new Date().toISOString() }).eq('id', data.user.id);
  return null;
}

export async function signOut() {
  await supabase.auth.signOut();
}

// api/client imports this module: load it lazily so there's no require cycle at startup
const api = () => import('../api/client');

async function sendAppleAuthorizationCode(authorizationCode: string) {
  try {
    const { apiBase, apiHeaders } = await api();
    const base = apiBase();
    if (!base) return;
    await fetch(`${base}/api/apple-token`, { method: 'POST', headers: await apiHeaders(), body: JSON.stringify({ authorizationCode }) });
  } catch {
    // best effort: never affects sign-in
  }
}

/** Deletes the account and everything stored with it (profile, Sign in with Apple link). */
export async function deleteAccount(): Promise<string | null> {
  const { apiBase, apiHeaders } = await api();
  const base = apiBase();
  if (base) {
    try {
      const res = await fetch(`${base}/api/delete-account`, { method: 'POST', headers: await apiHeaders(), body: '{}' });
      const json = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; message?: string } | null;
      if (!json?.ok) return json?.message || 'Couldn’t delete your account right now. Try again in a moment.';
    } catch {
      return 'Couldn’t reach the server. Are you online?';
    }
  } else {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return error.message;
  }
  await supabase.auth.signOut({ scope: 'local' });
  return null;
}
