// GET /support: the support page (App Store Support URL; the privacy and terms pages link to it).
import { handleSupport } from '../../src/server/support';

export function GET(request: Request) {
  return handleSupport(request, process.env);
}
