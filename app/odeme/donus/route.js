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
  const path = o?.key ? `/siparis/${o.orderNo}?k=${encodeURIComponent(o.key)}&odeme=1` : '/siparis-takip';
  // Ödeme çerçevesinin içindeysek üst pencereyi sipariş sayfasına geçir (betik kapalıysa bağlantı çalışır).
  if (request.headers.get('sec-fetch-dest') === 'iframe') {
    const nonce = request.headers.get('x-nonce') || '';
    const safe = path.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    return new Response(`<!doctype html><html lang="tr"><meta charset="utf-8"><title>Ödeme</title><body style="font:18px/1.5 Arial,sans-serif;padding:24px"><p><a href="${safe}" target="_top">Sipariş sayfasına geç</a></p><script nonce="${nonce}">window.top.location.replace(${JSON.stringify(path)})</script></body></html>`, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
  }
  return to(o?.key ? `/siparis/${o.orderNo}?k=${encodeURIComponent(o.key)}&odeme=1` : '/siparis-takip');
}
