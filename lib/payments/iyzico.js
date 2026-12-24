// iyzico Ödeme Formu (Checkout Form; https://docs.iyzico.com). Müşteri iyzico'nun ödeme sayfasına yönlenir; sonuç sunucudan sorgulanır.
// Ortam: IYZICO_API_KEY, IYZICO_SECRET_KEY; isteğe bağlı IYZICO_TEST=1 (sandbox).
import { randomBytes } from 'node:crypto';
import { cut, hmac, kurus, maxInstallment, money, same, splitName } from './util.js';

const env = (e = process.env) => ({ key: e.IYZICO_API_KEY || '', secret: e.IYZICO_SECRET_KEY || '', base: e.IYZICO_TEST === '1' ? 'https://sandbox-api.iyzipay.com' : 'https://api.iyzipay.com' });
export const configured = (e) => {
  const c = env(e);
  return Boolean(c.key && c.secret);
};
const INIT = '/payment/iyzipos/checkoutform/initialize/auth/ecom';
const DETAIL = '/payment/iyzipos/checkoutform/auth/ecom/detail';

export function authHeader(path, body, rnd, e = process.env) {
  const c = env(e);
  const sig = hmac(c.secret, rnd + path + body, 'hex');
  return `IYZWSv2 ${Buffer.from(`apiKey:${c.key}&randomKey:${rnd}&signature:${sig}`, 'utf8').toString('base64')}`;
}
/** İmzada kullanılan sayı biçimi: sondaki sıfırlar atılır ("10.50" → "10.5"). */
export const trimNum = (v) => {
  const s = String(v ?? '');
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
};

async function call(path, data, fetchImpl) {
  const c = env();
  const body = JSON.stringify(data);
  const rnd = `${Date.now()}${randomBytes(6).toString('hex')}`;
  const res = await fetchImpl(c.base + path, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', authorization: authHeader(path, body, rnd), 'x-iyzi-rnd': rnd }, body, signal: AbortSignal.timeout(25_000) });
  const j = await res.json().catch(() => null);
  if (!j) throw new Error(`iyzico: HTTP ${res.status}`);
  return j;
}

/** Ödeme formu isteği (saf). price = sepet satırlarının toplamı; paidPrice = kargo ve indirim sonrası çekilecek tutar. */
export function initBody({ ref, orderNo, total, customer, lines, shipping, ip, callbackUrl }, e = process.env) {
  const n = splitName(customer.name);
  const items = lines.map((l, i) => ({ id: cut(l.sku || `U${i}`, 60), name: cut(l.name, 120), category1: 'Denizcilik', itemType: 'PHYSICAL', price: money(l.price * l.qty) }));
  if (shipping > 0) items.push({ id: 'KARGO', name: 'Kargo', category1: 'Kargo', itemType: 'VIRTUAL', price: money(shipping) });
  const sum = items.reduce((t, x) => t + kurus(x.price), 0) / 100;
  const addr = { address: cut(`${customer.address} ${customer.district}`, 300), contactName: cut(customer.invoice === 'kurumsal' ? customer.company : customer.name, 120), city: cut(customer.city, 60), country: 'Turkey' };
  const max = maxInstallment(e);
  const allowed = [1, 2, 3, 6, 9, 12].filter((x) => x <= max);
  return {
    locale: 'tr',
    conversationId: ref,
    price: money(sum),
    paidPrice: money(total),
    currency: 'TRY',
    basketId: orderNo,
    paymentGroup: 'PRODUCT',
    callbackUrl,
    enabledInstallments: allowed,
    buyer: {
      id: ref,
      ...n,
      // iyzico bu alanı zorunlu tutar; mağaza T.C. kimlik no toplamaz, bu yüzden genel değer gönderilir.
      identityNumber: customer.invoice === 'kurumsal' && /^\d{10,11}$/.test(customer.taxNo || '') ? customer.taxNo : '11111111111',
      email: cut(customer.email, 100),
      gsmNumber: `+9${cut(customer.phone, 11)}`,
      registrationAddress: addr.address,
      city: addr.city,
      country: 'Turkey',
      ip: cut(ip, 39),
    },
    shippingAddress: { ...addr, contactName: cut(customer.name, 120) },
    billingAddress: addr,
    basketItems: items,
  };
}

export async function start(ctx, { fetchImpl = fetch } = {}) {
  const j = await call(INIT, initBody(ctx), fetchImpl);
  if (j.status !== 'success' || !j.token || !/^https:\/\/[a-z0-9.-]+\.(iyzipay|iyzico)\.com\//i.test(String(j.paymentPageUrl || ''))) throw new Error(`iyzico: ${cut(`${j.errorCode || ''} ${j.errorMessage || 'yanıt eksik'}`, 200)}`);
  if (!same(hmac(env().secret, [j.conversationId, j.token].join(':'), 'hex'), j.signature)) throw new Error('iyzico: yanıt imzası doğrulanamadı');
  return { type: 'redirect', url: j.paymentPageUrl, token: String(j.token) };
}

/** Sorgu yanıtı → { valid, ref, orderNo, ok, review, pending, paid, currency, providerId, error } (saf). */
export function readDetail(j, e = process.env) {
  // Ödeme tamamlanmadan sorgulanırsa imzasız hata / bekleme yanıtı gelir: kesin sonuç sayılmaz.
  if (j?.paymentStatus === 'FAILURE' || (j?.status === 'failure' && /^(1\d{4}|6\d{3,})$/.test(String(j.errorCode || '')))) return { valid: false, failed: true, error: cut(`${j.errorCode || ''} ${j.errorMessage || 'ödeme reddedildi'}`, 200) };
  if (j?.status !== 'success' || !j.paymentStatus) return { valid: false, pending: true, error: cut(`${j?.errorCode || ''} ${j?.errorMessage || ''}`, 200) };
  const sig = [j.paymentStatus, j.paymentId, j.currency, j.basketId, j.conversationId, trimNum(j.paidPrice), trimNum(j.price), j.token].map((x) => x ?? '').join(':');
  if (!same(hmac(env(e).secret, sig, 'hex'), j.signature)) return { valid: false, error: 'imza doğrulanamadı' };
  const paidOk = j.paymentStatus === 'SUCCESS';
  const fraud = Number(j.fraudStatus);
  return { valid: true, ref: String(j.conversationId || ''), orderNo: String(j.basketId || ''), ok: paidOk && fraud === 1, review: paidOk && fraud === 0, pending: !paidOk && /^(INIT|CALLBACK|PENDING|BKM)/.test(j.paymentStatus), paid: Number(j.paidPrice), currency: j.currency, providerId: String(j.paymentId || ''), error: paidOk ? (fraud === -1 ? 'risk denetiminden geçmedi' : '') : cut(j.errorMessage || j.paymentStatus, 200) };
}
export const retrieve = async (token, ref, { fetchImpl = fetch } = {}) => readDetail(await call(DETAIL, { locale: 'tr', conversationId: ref, token }, fetchImpl));
