import { notFound, redirect } from 'next/navigation';
import { ORDER_NO_RE } from '@/lib/shop-rules.js';
import { orderForPayment } from '@/lib/shop.js';
import { currentCustomer } from '@/lib/auth.js';
import { cardProvider, lastAttempt, PROVIDER_LABEL } from '@/lib/payments/index.js';
import { priceText } from '@/lib/ui-money.js';
import CardPayment from '@/components/CardPayment.js';

export const metadata = { title: 'Kartla ödeme', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export const dynamic = 'force-dynamic';

export default async function CardPage({ params, searchParams }) {
  const { no } = await params;
  const { k } = await searchParams;
  if (!ORDER_NO_RE.test(no)) notFound();
  const key = typeof k === 'string' ? k : '';
  const me = await currentCustomer();
  const o = await orderForPayment(no, { key, userId: me?.id });
  if (!o) notFound();
  const orderUrl = `/siparis/${no}${key ? `?k=${encodeURIComponent(key)}` : ''}`;
  if (o.payment_method !== 'kart' || o.status !== 'odeme-bekleniyor') redirect(orderUrl);
  if (['inceleme', 'odendi'].includes((await lastAttempt(o.id))?.status)) redirect(orderUrl);
  const p = cardProvider();
  return (
    <div className="pk-wrap pk-mid">
      <h1>Kartla ödeme</h1>
      <p className="pk-meta">Sipariş no: <strong>{no}</strong> · Ödenecek tutar: <strong>{priceText(Number(o.total))}</strong></p>
      <CardPayment no={no} k={key} orderUrl={orderUrl} label={p ? PROVIDER_LABEL[p] : ''} />
    </div>
  );
}
