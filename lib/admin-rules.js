// Yönetim paneli girdi kuralları (saf modül; istemci ve sunucu ortak kullanır, testler doğrudan çağırır).

import { MAX_ADET, PARA } from './panel-fiyat.js';

/** "12.500", "12500", "12.500,90" ve "12500.90" yazımlarını kabul eder. Boş: null (kaynak fiyatı). Geçersiz: NaN. */
export function parseTl(input) {
  let s = String(input ?? '').replace(/\s|TL|₺/gi, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  return /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : NaN;
}

export const MAX_ADMIN_PRICE = 99_999_999;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ürün düzenleme isteği: { id, amount: number|null, cur: TRY|USD|EUR, vat: boolean (true: tutar KDV hariç), stock: boolean|null,
 * qty: number|null (stok adedi), qtyPrev: number|null (sayfa açılırkenki adet), hidden: boolean }.
 */
export function validateProductInput(body) {
  const b = body || {};
  if (typeof b.id !== 'string' || !UUID_RE.test(b.id)) return { error: 'Geçersiz istek.' };
  let amount = null;
  if (b.amount !== null && b.amount !== undefined && b.amount !== '') {
    const n = typeof b.amount === 'number' ? b.amount : NaN;
    if (n > MAX_ADMIN_PRICE) return { error: 'Fiyat çok yüksek.' };
    if (!Number.isFinite(n) || n <= 0 || n > MAX_ADMIN_PRICE || Number(n.toFixed(2)) !== n) return { error: 'Fiyat 0\'dan büyük, en çok iki ondalıklı bir sayı olmalı.' };
    amount = n;
  }
  const cur = b.cur ?? 'TRY';
  if (!PARA.includes(cur)) return { error: 'Geçersiz para birimi.' };
  if (!(b.stock === null || b.stock === undefined || typeof b.stock === 'boolean')) return { error: 'Geçersiz stok seçimi.' };
  for (const q of [b.qty, b.qtyPrev]) if (!(q === null || q === undefined || (Number.isInteger(q) && q >= 0 && q <= MAX_ADET))) return { error: `Stok adedi 0 ile ${MAX_ADET} arasında tam sayı olmalı.` };
  if (typeof b.hidden !== 'boolean' || !(b.vat === undefined || typeof b.vat === 'boolean')) return { error: 'Geçersiz istek.' };
  const qty = b.qty ?? null;
  return { value: { id: b.id, amount, cur, vat: amount !== null && b.vat === true, stock: qty === null ? b.stock ?? null : null, qty, qtyPrev: b.qtyPrev ?? null, hidden: b.hidden } };
}

/** Yönetici parolası değişikliği isteğinin biçim denetimi (parola gücü ayrıca passwordProblem ile denetlenir). */
export function validatePasswordChange(body, { needCode = true } = {}) {
  const b = body || {};
  const current = typeof b.current === 'string' ? b.current : '';
  const next = typeof b.next === 'string' ? b.next : '';
  const code = typeof b.code === 'string' ? b.code.trim() : '';
  if (!current || !next || (needCode && !code)) return { error: 'Tüm alanları doldurun.' };
  if (current === next) return { error: 'Yeni parola eskisinden farklı olmalı.' };
  return { value: { current, next, code } };
}

/**
 * Yöneticide iki adımlı doğrulama: Emre'nin isteğiyle (2026-12-16) varsayılan olarak kapalı.
 * Yeniden açmak için Easypanel ortamına ADMIN_IKI_ADIM=acik yazın.
 */
export function adminMfaRequired(env = process.env) {
  return /^(acik|açık|1|true|evet)$/i.test(String(env.ADMIN_IKI_ADIM || '').trim());
}
