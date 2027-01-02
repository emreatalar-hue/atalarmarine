// Yönetim panelinden girilen fiyat (Emre'nin isteği, 2027-01-02: Marintek ve Dekamarine dışındaki ürünlerin fiyat ve stoğu panelden,
// TL / dolar / Euro). Girilen tutar, para birimi ve KDV seçimi saklanır (products.admin_amount, admin_cur, admin_vat); sitedeki TL fiyat
// (admin_price) bundan hesaplanır. Dövizli fiyat her eşitlemede günün TCMB efektif satış kuruyla yenilenir (lib/kur.js). Saf modül.
import { roundRetail } from './yuvarla.js';

export const PARA = ['TRY', 'USD', 'EUR'];
export const PARA_ADI = { TRY: 'TL', USD: 'USD ($)', EUR: 'EUR (€)' };
export const KDV = 1.2;
export const MAX_ADET = 99_999;

/**
 * Sitede gösterilecek KDV dahil TL fiyat. TL tutar olduğu gibi kalır (KDV hariçse %20 eklenir); dövizli tutar TL'ye çevrilip sitenin
 * yuvarlama kuralıyla yukarı yuvarlanır (lib/yuvarla.js). Kur yoksa ya da tutar geçersizse null.
 */
export function panelFiyat({ amount, cur = 'TRY', vat = false }, rates = {}) {
  const n = Number(amount);
  if (!(n > 0) || !Number.isFinite(n) || !PARA.includes(cur)) return null;
  const net = vat ? n * KDV : n;
  if (cur === 'TRY') return Math.round(net * 100 + 1e-6) / 100;
  const kur = Number(rates?.[cur]);
  return kur > 0 ? roundRetail(net * kur) : null;
}

/** Stok kararı: adet girilmişse adet belirler, yoksa "stokta / tükendi" seçimi, o da yoksa kaynak. */
export const stokSecimi = (p) => (p.admin_qty != null ? 'adet' : p.admin_stock == null ? '' : String(p.admin_stock));
