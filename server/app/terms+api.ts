// GET /terms: terms of use (App Store + paywall link to it).
import { handleTerms } from '../../src/server/legal';

export function GET(request: Request) {
  return handleTerms(request, process.env);
}
