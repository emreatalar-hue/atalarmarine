// Sanal POS bağdaştırıcılarının ortak yardımcıları (saf).
import { createHmac, timingSafeEqual } from 'node:crypto';

export const hmac = (key, data, enc = 'base64') => createHmac('sha256', String(key)).update(String(data), 'utf8').digest(enc);
export function same(a, b) {
  const x = Buffer.from(String(a ?? ''));
  const y = Buffer.from(String(b ?? ''));
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}
export const kurus = (v) => Math.round(Number(v) * 100);
export const money = (v) => (Math.round(Number(v) * 100) / 100).toFixed(2);
/** En çok taksit: ODEME_TAKSIT (1 = tek çekim, varsayılan; 2–12). */
export function maxInstallment(env = process.env) {
  const n = Math.floor(Number(env.ODEME_TAKSIT));
  return n >= 2 && n <= 12 ? n : 1;
}
export const cut = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
export function splitName(name) {
  const p = cut(name, 120).split(' ');
  return p.length > 1 ? { name: p.slice(0, -1).join(' '), surname: p[p.length - 1] } : { name: p[0] || '-', surname: p[0] || '-' };
}
