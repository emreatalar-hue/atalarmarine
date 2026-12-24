// Yalnız yerel geliştirme: sahte ödeme sonucu (lib/payments demoAllowed). Canlıda 404.
import { demoAllowed, settle } from '@/lib/payments/index.js';
import { one } from '@/lib/db.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!demoAllowed()) return new Response('Not Found', { status: 404 });
  const f = new URLSearchParams(await request.text());
  const ref = String(f.get('r') || '');
  const a = await one("SELECT amount FROM payment_attempts WHERE ref = $1 AND provider = 'deneme'", [ref]);
  if (!a) return new Response('Not Found', { status: 404 });
  const ok = f.get('s') === '1';
  await settle('deneme', { ref, ok, paid: ok ? Number(a.amount) : 0, currency: 'TL', providerId: 'DENEME', error: ok ? '' : 'Kart reddedildi (deneme)' }, {});
  return new Response(null, { status: 303, headers: { location: `/odeme/donus?r=${ref}` } });
}
