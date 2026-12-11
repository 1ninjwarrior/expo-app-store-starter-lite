// Shared by the app and the server. Pure TS.

/** The app sends EXPO_PUBLIC_API_TOKEN in this header; the server compares it with APP_API_TOKEN. A speed bump
 * against casual abuse, not a secret (it ships inside the app). The real gate is the user's Supabase session. */
export const API_TOKEN_HEADER = 'x-app-token';
