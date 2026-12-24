// iyzico ödeme sayfasından dönüş (tarayıcı POST eder: token). Sonuç iyzico'dan sorgulanır, sonra sipariş sayfasına yönlenir.
import { settleIyzico } from '@/lib/payments/index.js';
import { clientIp } from '@/lib/ip.js';
import { rateLimit } from '@/lib/security.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const go = (path) => new Response(null, { status: 303, headers: { location: path, 'cache-control': 'no-store' } });

export async function POST(request) {
  if (Number(request.headers.get('content-length') || 0) > 20_000) return new Response('too large', { status: 413 });
  if (!(await rateLimit(`iyz:${clientIp(request.headers)}`, 60, 600))) return go('/siparis-takip');
  const token = new URLSearchParams((await request.text()).slice(0, 20_000)).get('token');
  try {
    const ref = await settleIyzico(token);
    return go(ref ? `/odeme/donus?r=${ref}` : '/siparis-takip');
  } catch (err) {
    console.error('[iyzico]', err.message);
    return go('/siparis-takip');
  }
}
