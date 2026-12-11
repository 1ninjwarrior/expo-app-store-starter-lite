// Server-only API route: store the Sign in with Apple refresh token (so account deletion can revoke it).
// Needs APP_API_TOKEN, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY and APPLE_SIGNIN_KEY / APPLE_KEY_ID / APPLE_TEAM_ID / APPLE_CLIENT_ID.
import { handleAppleToken } from '../../../src/server/account';

export function POST(request: Request) {
  return handleAppleToken(request, process.env);
}
