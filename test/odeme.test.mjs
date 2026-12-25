import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import * as paytr from '../lib/payments/paytr.js';
import * as iyzico from '../lib/payments/iyzico.js';
import { cardProvider, demoAllowed } from '../lib/payments/index.js';
import { orderDocs } from '../lib/legal-docs.js';
import { roundRetail } from '../lib/sync/sualti.js';
import { parseSchedule } from '../lib/sync/marintek-schedule.js';
import { marintekRate } from '../lib/sync/marintek.js';

const P = { PAYTR_MERCHANT_ID: '100', PAYTR_MERCHANT_KEY: 'anahtar', PAYTR_MERCHANT_SALT: 'tuz' };
const CTX = { ref: 'AM2612240001Xab', orderNo: 'AM-261224-00001', total: 1795.5, shipping: 300, ip: '1.2.3.4', okUrl: 'https://x/ok', failUrl: 'https://x/f', callbackUrl: 'https://x/cb', customer: { name: 'Ali Can Deniz', email: 'a@b.co', phone: '05321112233', address: 'Sahil Mah. 1. Sk No 2', district: 'Çeşme', city: 'İzmir', invoice: 'bireysel' }, lines: [{ sku: 'A', name: 'Çıpa', price: 747.75, qty: 2 }] };

test('paytr: jeton imzası belgedeki sırayla, tutar kuruş, tek çekim', () => {
  const f = paytr.tokenFields(CTX, P);
  assert.equal(f.payment_amount, '179550');
  assert.equal(f.no_installment, '1');
  const s = f.merchant_id + f.user_ip + f.merchant_oid + f.email + f.payment_amount + f.user_basket + f.no_installment + f.max_installment + f.currency + f.test_mode;
  assert.equal(f.paytr_token, createHmac('sha256', 'anahtar').update(s + 'tuz').digest('base64'));
  assert.deepEqual(JSON.parse(Buffer.from(f.user_basket, 'base64').toString()), [['Çıpa', '747.75', 2]]);
  assert.equal(paytr.tokenFields(CTX, { ...P, ODEME_TAKSIT: '6' }).max_installment, '6');
});

test('paytr: bildirim yalnız doğru imzayla geçer; tutar değiştirilirse reddedilir', () => {
  const b = { merchant_oid: 'X1', status: 'success', total_amount: '179550' };
  b.hash = createHmac('sha256', 'anahtar').update(`X1tuzsuccess179550`).digest('base64');
  assert.deepEqual([paytr.readCallback(b, P).ok, paytr.readCallback(b, P).paid], [true, 1795.5]);
  assert.equal(paytr.readCallback({ ...b, total_amount: '1' }, P).valid, false);
  assert.equal(paytr.readCallback({ ...b, status: 'failed' }, P).valid, false);
  assert.equal(paytr.readCallback(b, {}).valid, false, 'anahtar yoksa hiçbir bildirim geçmez');
});

const I = { IYZICO_API_KEY: 'k', IYZICO_SECRET_KEY: 'gizli' };
test('iyzico: istek toplamı satırlarla tutar, yetki başlığı doğru', () => {
  const b = iyzico.initBody(CTX, I);
  assert.equal(b.price, b.basketItems.reduce((t, x) => t + Number(x.price), 0).toFixed(2));
  assert.equal(b.paidPrice, '1795.50');
  assert.deepEqual([b.buyer.name, b.buyer.surname, b.buyer.gsmNumber], ['Ali Can', 'Deniz', '+905321112233']);
  assert.deepEqual(b.enabledInstallments, [1]);
  const raw = Buffer.from(iyzico.authHeader('/p', '{}', 'r', I).replace('IYZWSv2 ', ''), 'base64').toString();
  assert.equal(raw, `apiKey:k&randomKey:r&signature:${createHmac('sha256', 'gizli').update('r/p{}').digest('hex')}`);
});

test('iyzico: sonuç imzası, risk durumu ve tamamlanmamış ödeme', () => {
  const j = { status: 'success', paymentStatus: 'SUCCESS', paymentId: '9', currency: 'TRY', basketId: 'AM-1', conversationId: 'R', paidPrice: '1795.50', price: '1795.50', token: 't', fraudStatus: 1 };
  j.signature = createHmac('sha256', 'gizli').update('SUCCESS:9:TRY:AM-1:R:1795.5:1795.5:t').digest('hex');
  assert.equal(iyzico.readDetail(j, I).ok, true);
  assert.deepEqual([iyzico.readDetail({ ...j, fraudStatus: 0 }, I).ok, iyzico.readDetail({ ...j, fraudStatus: 0 }, I).review], [false, true]);
  assert.equal(iyzico.readDetail({ ...j, paidPrice: '1' }, I).valid, false);
  assert.equal(iyzico.readDetail({ status: 'failure' }, I).pending, true);
});

test('sağlayıcı: anahtar eksikse kart kapalı; deneme modu yalnız yerel adreste', () => {
  assert.equal(cardProvider({ ODEME_SAGLAYICI: 'paytr' }), null);
  assert.equal(cardProvider({ ODEME_SAGLAYICI: 'paytr', ...P }), 'paytr');
  assert.equal(cardProvider({ ODEME_SAGLAYICI: 'iyzico', ...I }), 'iyzico');
  assert.equal(demoAllowed({ ODEME_SAGLAYICI: 'deneme', APP_URL: 'https://atalarmarine.com' }), false);
  assert.equal(demoAllowed({ ODEME_SAGLAYICI: 'deneme', APP_URL: 'http://127.0.0.1:3000' }), true);
});

test('sözleşme metni seçilen ödeme yöntemini yazar', () => {
  const o = { customer: CTX.customer, lines: CTX.lines, subtotal: 1495.5, discount: 0, coupon: null, shipping: 300, total: 1795.5 };
  const seller = { title: 'T', address: 'A', phone: '1', email: 'e' };
  const k = orderDocs({ seller, payDays: 3, order: { ...o, method: 'kart' } });
  for (const x of [k.preInfo, k.contract]) {
    assert.match(x, /Ödeme şekli: Kredi \/ banka kartı/);
    assert.doesNotMatch(x, /Ödeme şekli: Havale|<p><p>|otomotiv/i);
  }
  assert.match(orderDocs({ seller, payDays: 3, order: o }).contract, /Ödeme şekli: Havale \/ EFT/);
});

test('fiyat ve takvim kuralları', () => {
  assert.deepEqual([83421, 83995, 83996, 1240, 1295, 9996, 0].map(roundRetail), [83995, 83995, 84995, 1295, 1295, 10095, 0]);
  assert.deepEqual([5.29, 6, 94.2, 499.5, 500, 500.01, 560].map(roundRetail), [6, 6, 95, 500, 500, 595, 595], '500 TL ve altı: yukarı tam lira');
  delete process.env.MARINTEK_INDIRIM;
  assert.equal(marintekRate(), 0);
  delete process.env.MARINTEK_SCHEDULE;
  assert.deepEqual(parseSchedule(), { days: [1, 2, 3, 4, 5, 6, 7], hour: 15, minute: 30 });
});

test('sipariş kurtarma alanı AM- numarasını kabul eder; kart ödemesi dönüşü çerçeveden çıkar', async () => {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('../components/AccountRecovery.js', import.meta.url), 'utf8');
  const pattern = new RegExp(`^(?:${src.match(/pattern="([^"]+)"/)[1]})$`);
  assert.ok(pattern.test('AM-261224-00001'));
  assert.ok(!pattern.test('PK-261224-00001'));
  const donus = await readFile(new URL('../app/odeme/donus/route.js', import.meta.url), 'utf8');
  assert.match(donus, /window\.top\.location\.replace/);
});

test('iyzico: reddedilmiş deneme belirteç ömrü boyunca yeniden sorgulanır; sipariş bundan önce kapanmaz', async () => {
  const { readFile } = await import('node:fs/promises');
  const s = await readFile(new URL('../lib/payments/index.js', import.meta.url), 'utf8');
  assert.match(s, /status = 'basarisiz' AND created_at > now\(\) - interval '150 minutes'/);
  assert.match(s, /a\.created_at > now\(\) - interval '3 hours'/);
});

test('yalnız teklifle satılan listede fiyat süzgeci gizlidir (varsayılan süzgeç "0-0")', async () => {
  const { readFile } = await import('node:fs/promises');
  const { DEFAULT_FILTERS } = await import('../lib/rows.js');
  assert.equal(DEFAULT_FILTERS.fiyat, '0-0');
  assert.match(await readFile(new URL('../components/Vitrin.js', import.meta.url), 'utf8'), /sf\.fiyat === DEFAULT_FILTERS\.fiyat && firstRows\.length > 0/);
});
