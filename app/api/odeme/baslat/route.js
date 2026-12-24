// Kartlı ödemeyi başlatır: { no, k } → { type: 'iframe' | 'redirect', url }.
import { NextResponse } from 'next/server';
import { ORDER_NO_RE } from '@/lib/shop-rules.js';
import { orderForPayment } from '@/lib/shop.js';
import { startPayment } from '@/lib/payments/index.js';
import { currentCustomer } from '@/lib/auth.js';
import { clientIp } from '@/lib/ip.js';
import { sameOrigin, readJson, rateLimit } from '@/lib/security.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const reply = (status, data) => NextResponse.json(data, { status, headers: { 'cache-control': 'no-store' } });

export async function POST(request) {
  if (!sameOrigin(request)) return reply(403, { ok: false, error: 'Geçersiz istek kaynağı.' });
  let b;
  try {
    b = await readJson(request, 2000);
  } catch {
    return reply(400, { ok: false, error: 'Geçersiz istek.' });
  }
  const no = String(b.no || '');
  if (!ORDER_NO_RE.test(no)) return reply(400, { ok: false, error: 'Geçersiz istek.' });
  const ip = clientIp(request.headers);
  if (!(await rateLimit(`pay:${ip}`, 20, 3600))) return reply(429, { ok: false, error: 'Çok fazla deneme yapıldı. Lütfen biraz sonra yeniden deneyin.' });
  const me = await currentCustomer();
  const o = await orderForPayment(no, { key: typeof b.k === 'string' ? b.k : '', userId: me?.id });
  if (!o) return reply(404, { ok: false, error: 'Sipariş bulunamadı.' });
  if (!(await rateLimit(`payorder:${no}`, 15, 3600))) return reply(429, { ok: false, error: 'Bu sipariş için çok fazla deneme yapıldı. Lütfen biraz sonra yeniden deneyin.' });
  if (o.payment_method !== 'kart' || o.status !== 'odeme-bekleniyor') return reply(409, { ok: false, done: true, error: 'Bu sipariş için kartlı ödeme beklenmiyor.' });
  const r = await startPayment(o, { ip: ip || '127.0.0.1', base: (process.env.APP_URL || 'https://atalarmarine.com').replace(/\/+$/, '') });
  if (r.done) return reply(409, { ok: false, done: true, error: r.error });
  return r.error ? reply(502, { ok: false, error: r.error }) : reply(200, { ok: true, ...r });
}
