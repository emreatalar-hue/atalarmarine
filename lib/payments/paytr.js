// PayTR iFrame API (https://dev.paytr.com/iframe-api). Kart formu PayTR'nin sayfasında açılır; kesin sonuç bildirim adresine gelir.
// Ortam: PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY, PAYTR_MERCHANT_SALT; isteğe bağlı PAYTR_TEST=1.
// PayTR paneli > Bildirim URL: https://atalarmarine.com/api/odeme/paytr
import { cut, hmac, kurus, maxInstallment, money, same } from './util.js';

const env = (e = process.env) => ({ id: e.PAYTR_MERCHANT_ID || '', key: e.PAYTR_MERCHANT_KEY || '', salt: e.PAYTR_MERCHANT_SALT || '', test: e.PAYTR_TEST === '1' ? '1' : '0' });
export const configured = (e) => {
  const c = env(e);
  return Boolean(c.id && c.key && c.salt);
};
export const FRAME = 'https://www.paytr.com';

/** get-token isteğinin alanları (saf; imza dahil). */
export function tokenFields({ ref, total, customer, lines, ip, okUrl, failUrl }, e = process.env) {
  const c = env(e);
  const basket = Buffer.from(JSON.stringify(lines.map((l) => [cut(l.name, 120), money(l.price), l.qty])), 'utf8').toString('base64');
  const inst = maxInstallment(e);
  const f = {
    merchant_id: c.id,
    user_ip: cut(ip, 39),
    merchant_oid: ref,
    email: cut(customer.email, 100),
    payment_amount: String(kurus(total)),
    user_basket: basket,
    no_installment: inst > 1 ? '0' : '1',
    max_installment: inst > 1 ? String(inst) : '0',
    currency: 'TL',
    test_mode: c.test,
  };
  const hash = Object.values(f).join('');
  return {
    ...f,
    paytr_token: hmac(c.key, hash + c.salt),
    user_name: cut(customer.name, 60),
    user_address: cut(`${customer.address} ${customer.district} / ${customer.city}`, 400),
    user_phone: cut(customer.phone, 20),
    merchant_ok_url: okUrl,
    merchant_fail_url: failUrl,
    timeout_limit: '30',
    debug_on: c.test,
    lang: 'tr',
  };
}

export async function start(ctx, { fetchImpl = fetch } = {}) {
  const res = await fetchImpl(`${FRAME}/odeme/api/get-token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(tokenFields(ctx)).toString(), signal: AbortSignal.timeout(20_000) });
  const j = await res.json().catch(() => null);
  if (j?.status !== 'success' || !/^[A-Za-z0-9_-]{10,200}$/.test(String(j.token || ''))) throw new Error(`PayTR: ${cut(j?.reason || `HTTP ${res.status}`, 200)}`);
  return { type: 'iframe', url: `${FRAME}/odeme/guvenli/${j.token}` };
}

/** Bildirim gövdesi → { valid, ref, ok, paid (çekilen, imzalı tutar), error } */
export function readCallback(p, e = process.env) {
  const c = env(e);
  const valid = configured(e) && same(hmac(c.key, `${p.merchant_oid}${c.salt}${p.status}${p.total_amount}`), p.hash);
  if (!valid) return { valid: false };
  const ok = p.status === 'success';
  const paid = Number(p.total_amount) / 100;
  return { valid: true, ref: String(p.merchant_oid), ok, paid, test: p.test_mode === '1', currency: p.currency ? String(p.currency) : 'TL', error: ok ? '' : cut(`${p.failed_reason_code || ''} ${p.failed_reason_msg || ''}`, 200) };
}
