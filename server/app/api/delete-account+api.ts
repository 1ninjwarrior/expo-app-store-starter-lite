// Server-only API route: delete the signed-in user's account (revokes Sign in with Apple first when we can).
// Needs APP_API_TOKEN, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY (APPLE_* optional).
import { handleDeleteAccount } from '../../../src/server/account';

export function POST(request: Request) {
  return handleDeleteAccount(request, process.env);
}
