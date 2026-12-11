// GET /privacy: the privacy policy page (App Store + paywall link to it).
import { handlePrivacy } from '../../src/server/legal';

export function GET(request: Request) {
  return handlePrivacy(request, process.env);
}
