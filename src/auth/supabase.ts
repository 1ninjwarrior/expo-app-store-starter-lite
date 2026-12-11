// The Supabase client (accounts, plan, cloud backup). The session persists in expo-sqlite's localStorage.
// Public values only: row level security on every table is what keeps data private.
import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/** false in a build without Supabase env vars: the app still works fully offline, accounts just aren't offered. */
export const accountsEnabled = !!(url && key);

export const supabase = createClient(url || 'https://invalid.supabase.co', key || 'missing', {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // magic links come back as <scheme>://auth?code=… and are exchanged with the verifier stored on this phone
    flowType: 'pkce',
  },
});

// Refresh tokens only while the app is in the foreground.
AppState.addEventListener('change', (state) => {
  if (!accountsEnabled) return;
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
