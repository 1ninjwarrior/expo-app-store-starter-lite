// App side of the API (server/). No secrets here: the Supabase secret key only exists on the server.

import Constants from 'expo-constants';
import { accessToken } from '../auth/session';
import { accountsEnabled, supabase } from '../auth/supabase';
import { APP } from '../config';
import { API_TOKEN_HEADER } from '../shared/api';

/** Local API server for development: `npm run server`. */
const DEV_API_PORT = 8090;

/** EXPO_PUBLIC_API_BASE wins (the EAS Hosting URL); in dev, the API server on the same machine as Metro. */
export function apiBase(): string | null {
  const env = process.env.EXPO_PUBLIC_API_BASE?.trim();
  if (env) return env.replace(/\/+$/, '');
  if (__DEV__) {
    const host = Constants.expoConfig?.hostUri?.split('/')[0].split(':')[0];
    if (host) return `http://${host}:${DEV_API_PORT}`;
  }
  return null;
}

/** Public pages (support, privacy, terms): the API host, or the production site when this build has none. */
export const siteBase = () => apiBase() ?? APP.siteUrl;

/** Headers for our API: the app token + the signed-in user's session (refreshed by supabase-js if expired). */
export async function apiHeaders(): Promise<Record<string, string>> {
  let token: string | null = null;
  if (accountsEnabled) {
    try {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token ?? null;
    } catch {
      token = accessToken();
    }
  }
  return {
    'content-type': 'application/json',
    [API_TOKEN_HEADER]: process.env.EXPO_PUBLIC_API_TOKEN ?? '',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
}
