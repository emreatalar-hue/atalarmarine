// PayTR bildirim adresi (sunucudan sunucuya). İmza doğrulanır; yanıt düz metin "OK" olmazsa PayTR yeniden gönderir.
import { readCallback } from '@/lib/payments/paytr.js';
import { settle } from '@/lib/payments/index.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const text = (s, status = 200) => new Response(s, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export async function POST(request) {
  if (Number(request.headers.get('content-length') || 0) > 20_000) return text('too large', 413);
  const body = Object.fromEntries(new URLSearchParams((await request.text()).slice(0, 20_000)));
  const r = readCallback(body);
  if (!r.valid) return text('bad hash', 400);
  // Test modu açık değilken gelen test bildirimi gerçek ödeme sayılmaz.
  if (r.ok && r.test && process.env.PAYTR_TEST !== '1') return text('OK');
  try {
    const s = await settle('paytr', r, { status: body.status, total_amount: body.total_amount, payment_amount: body.payment_amount, currency: body.currency, payment_type: body.payment_type, code: body.failed_reason_code, msg: body.failed_reason_msg });
    if (s.unknown) console.error('[paytr] bilinmeyen işlem', String(r.ref).slice(0, 20));
    return text('OK');
  } catch (err) {
    console.error('[paytr]', err.message);
    return text('error', 500);
  }
}
