// Ödeme sayfasından dönüş: işlem numarasından sipariş sayfasına yönlendirir. Burada ödeme onaylanmaz.
import { orderForRef } from '@/lib/payments/index.js';
import { clientIp } from '@/lib/ip.js';
import { rateLimit } from '@/lib/security.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  const to = (path) => new Response(null, { status: 303, headers: { location: path, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
  if (!(await rateLimit(`paydon:${clientIp(request.headers)}`, 60, 600))) return to('/siparis-takip');
  const o = await orderForRef(new URL(request.url).searchParams.get('r')).catch(() => null);
  return to(o?.key ? `/siparis/${o.orderNo}?k=${encodeURIComponent(o.key)}&odeme=1` : '/siparis-takip');
}
