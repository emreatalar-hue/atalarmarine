// Ağır zincir kargosu (Emre'nin kararı, 2027-01-01: "ağır zincirlerde kargoyu teklif alın yap"). Sepetteki zincirlerin toplam ağırlığı
// ZINCIR_KG_SINIR'ı aşarsa kargo ücreti kurala göre hesaplanmaz, teklifle verilir: sepet WhatsApp / telefona yönlendirir, sunucu sipariş
// açmaz (lib/shop.js). Sınıra kadar olan zincirde normal kargo kuralı geçerlidir (lib/shipping.js). Saf modül.
import { birimOf } from './unit.js';

export const ZINCIR_KG_SINIR = 30;

// DIN 766 zincirin yaklaşık metre ağırlığı (kg); çap mm.
export const KG_M = { 3: 0.2, 4: 0.35, 5: 0.5, 6: 0.8, 7: 1.1, 8: 1.4, 10: 2.35, 12: 3.35, 13: 3.8, 14: 4.4, 16: 5.8 };
// Çapı yazmayan zincirde bakla adımından (P, mm) çap.
const P_CAP = { 18.5: 6, 24: 8, 28: 10, 30: 10, 36: 12 };
// Ne çapı ne adımı yazan zincirler (kopma yükünden bulunan çap).
const CAP = { '0136713': 13 };
const num = (v) => Number(String([].concat(v ?? '')[0] ?? '').replace(',', '.').match(/\d+(\.\d+)?/)?.[0] || 0);

/** Özelliklerden zincir çapı (mm): yazan çap ya da bakla adımından; bilinmiyorsa 0. */
export const zincirCapi = (a) => num(a?.['Çap']) || num(a?.['Ø (mm)']) || P_CAP[num(a?.['P (mm)'])] || 0;

/** Zincirin satış birimi başına ağırlığı (kg); zincir değilse, metre ya da kg ile satılmıyorsa 0. p: { sku, name, attrs }. */
export function zincirKg(p) {
  const birim = birimOf(p?.attrs);
  const ad = String(p?.name || '').toLocaleLowerCase('tr-TR');
  if (!birim || !/(^|[\s,])zincir(?=$|[\s,(-])/u.test(ad)) return 0;
  if (birim === 'kg') return 1;
  const a = p.attrs;
  const kgm = num(a['Kg/m']);
  if (kgm) return kgm;
  const cap = zincirCapi(a) || CAP[p.sku] || 0;
  return KG_M[cap] || Math.round(cap * cap * 0.0225 * 100) / 100;
}

/** Stoktaki satırların zincir ağırlığı (kg, tam sayıya yuvarlı) ve kargonun teklifle verilip verilmeyeceği. lines: [{ kg, qty, inStock }]. */
export function agirZincir(lines) {
  const g = (Array.isArray(lines) ? lines : []).reduce((s, l) => s + (l.inStock === false ? 0 : Math.round((l.kg || 0) * 1000) * l.qty), 0);
  const teklif = g > ZINCIR_KG_SINIR * 1000; // aşıldıysa yukarı yuvarlanır (30,2 kg "yaklaşık 31 kg")
  return { kg: teklif ? Math.ceil(g / 1000) : Math.round(g / 1000), teklif };
}

/** Ürün sayfası ve sepette yazan kural cümlesi. */
export const AGIR_ZINCIR_NOTU = `Toplam ağırlığı ${ZINCIR_KG_SINIR} kg'ı aşan zincirlerde kargo ücreti için teklif verilir.`;
export const AGIR_ZINCIR_HATA = `Sepetinizdeki zincirlerin toplam ağırlığı ${ZINCIR_KG_SINIR} kg'ı aşıyor. Kargo ücreti için bize ulaşın ya da miktarı azaltın.`;

// Birimi yazmayan zincir (Dekamarine galvaniz): fiyatının metre mi kg mı olduğu bilinmez.
const birimsizZincir = (x) => !birimOf(x.attrs) && /baklalı galvaniz zincir/u.test(String(x.name || '').toLocaleLowerCase('tr-TR'));
/** Karşılaştırma tablosunda "… TL daha yüksek" yalnız aynı birimle satılan iki ürün arasında yazılır. */
export const farkYazilir = (a, b) => birimOf(a.attrs) === birimOf(b.attrs) && !birimsizZincir(a) && !birimsizZincir(b);
