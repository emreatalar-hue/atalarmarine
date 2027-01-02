// Kargo kuralı (Emre'nin kararı, 2026-12): birim fiyatı KARGO_ESIK (varsayılan 1.500 TL) altında olan HER sepet satırı
// (her farklı ürün) için ayrı KARGO_UCRETI (varsayılan 300 TL) alınır; aynı ürünün adedi ücreti çoğaltmaz.
// Eşik ve üzerindeki ürünlerde kargo ücretsizdir ("kargo ve KDV dahil").
// Saf modül: veritabanına ve Node'a özgü API'lere dokunmaz; hem sunucuda hem tarayıcıda (ürün kartları, sepet) kullanılır.
//
// Ortam değişkenleri: KARGO_ESIK, KARGO_UCRETI. next.config.mjs bunları derleme anında hem sunucu
// hem tarayıcı paketine yazar (sepette görünen tutar ile sunucunun hesapladığı tutar aynı kalsın diye). Değer
// değiştirildiğinde yeniden derleme (yeniden dağıtım) gerekir. Geçersiz değer yok sayılır, varsayılan kullanılır.
// Kupon: indirim yalnız ürün ara toplamına uygulanır; kuponun "en az tutar" koşulu da ürün ara toplamına bakar.
// Kargo indirimden etkilenmez: toplam = ara toplam − indirim + kargo.

import { sepetSetleri } from './setler.js';

export const DEFAULT_THRESHOLD = 1500;
export const DEFAULT_FEE = 300;

/** "1500", "1.500", "1500,50" gibi değerleri sayıya çevirir; boş/geçersiz/aralık dışıysa varsayılan döner. */
export function parseAmount(v, def, { min = 0, max = 1_000_000 } = {}) {
  if (v === undefined || v === null) return def;
  let s = String(v).trim().replace(/\s+/g, '');
  if (!s) return def;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return def;
  const n = Number(s);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : def;
}

/** Ortamdan kargo ayarı. process.env.X yazımı bilerek açık bırakıldı (derlemede değerle değiştirilir). */
export function shippingConfig(env = { KARGO_ESIK: process.env.KARGO_ESIK, KARGO_UCRETI: process.env.KARGO_UCRETI }) {
  return {
    threshold: parseAmount(env.KARGO_ESIK, DEFAULT_THRESHOLD, { min: 0, max: 10_000_000 }),
    fee: parseAmount(env.KARGO_UCRETI, DEFAULT_FEE, { min: 0, max: 100_000 }),
  };
}

const CFG = shippingConfig();
export const SHIPPING_THRESHOLD = CFG.threshold;
export const SHIPPING_FEE = CFG.fee;

/**
 * "Sepete tek kargo" (auto) kuralı bu sitede yoktur: her satır yukarıdaki kurala tabidir. Sepet, belge, e-posta ve feed kodunun okuduğu alanlar
 * (auto, autoFee) uyumluluk için durur ve hep boştur.
 */
export const isAutoPart = () => false;

/** Bu birim fiyattaki ürüne ayrıca kargo ücreti eklenir mi? (fiyat > 0 ve eşiğin altında; eşik dahil değildir) */
export function isShippingExtra(price, cfg = CFG) {
  const n = Number(price);
  return cfg.fee > 0 && Number.isFinite(n) && n > 0 && n < cfg.threshold;
}

/** Ürünün tek başına kargo ücreti (yoksa 0). İkinci bağımsız değişken kullanılmaz (uyumluluk). */
export const unitShippingFee = (price, _auto = false, cfg = CFG) => (isShippingExtra(price, cfg) ? cfg.fee : 0);

/**
 * Sepet satırlarının kargo ücreti. lines: [{ sku, price, qty?, inStock? }]. inStock === false olan satırlar hesaba katılmaz (siparişe
 * giremez). Birim fiyat eşiğin altındaysa satır başına cfg.fee (adet çoğaltmaz). Hazır set (lib/setler.js) sepette tamamsa
 * set parçalarından yalnız ilkinde ücret alınır, ötekiler set: true ile 0'dır. Dönüş: { lines: [{ sku, fee, set? }], total, count, sets, auto }
 * (count: alınan kargo ücreti sayısı; auto: hep boş, yukarıdaki not). Tutarlar kuruş hassasiyetindedir.
 */
export function shippingFor(lines, cfg = CFG) {
  const out = [];
  let kurus = 0;
  let count = 0;
  const inSet = sepetSetleri((Array.isArray(lines) ? lines : []).filter((l) => l && l.inStock !== false).map((l) => l.sku));
  const paid = new Set();
  const setler = new Set();
  for (const l of Array.isArray(lines) ? lines : []) {
    if (!l || l.inStock === false) continue;
    let fee = isShippingExtra(l.price, cfg) ? cfg.fee : 0;
    const set = fee ? inSet.get(l.sku) : null;
    const birlikte = Boolean(set) && paid.has(set.slug); // setin kargosu önceki parçada alındı
    if (birlikte) fee = 0;
    else if (set) paid.add(set.slug);
    if (birlikte) setler.add(set.slug);
    if (fee) count++;
    kurus += Math.round(fee * 100);
    out.push({ sku: l.sku, fee, ...(birlikte ? { set: true } : {}) });
  }
  return { lines: out, total: kurus / 100, count, sets: setler.size, auto: { lines: 0, subtotal: 0, fee: 0, remaining: 0 } };
}

/** Toplam = ara toplam − indirim + kargo (kuruş hassasiyetinde). */
export const grandTotal = (subtotal, discount, shipping) =>
  (Math.round(Number(subtotal || 0) * 100) - Math.round(Number(discount || 0) * 100) + Math.round(Number(shipping || 0) * 100)) / 100;

const tl = (n) => Number(n).toLocaleString('tr-TR', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' TL';

/** Fiyatın yanındaki kısa not: ürün kartı, karşılaştırma, mobil sepet çubuğu vb. */
export function priceNote(price, { cfg = CFG } = {}) {
  return isShippingExtra(price, cfg) ? `KDV dahil, kargo hariç (+${tl(cfg.fee)} kargo)` : 'kargo ve KDV dahil';
}

/** Site geneli metinler için: "1.500 TL ve üzeri ürünlerde kargo ve KDV dahil". */
export const thresholdText = (cfg = CFG) => tl(cfg.threshold);
export const feeText = (cfg = CFG) => tl(cfg.fee);
export const autoFeeText = feeText; // lib/ui-money.js uyumluluğu

/** Sepet / sipariş özeti satır adları. */
export const lineShipLabel = (cfg = CFG, set = false) => `Kargo (${tl(cfg.threshold)} altındaki her ürün için ${tl(cfg.fee)}${set ? ', hazır sette tek ücret' : ''})`;
export const AUTO_SHIP_LABEL = 'Kargo (tek seferlik)'; // hiç gösterilmez (auto hep boş)

/** Hazır set kargosu, tek cümle (sözleşme, sepet, set sayfası). */
export const setKargoText = (cfg = CFG) => `Hazır setlerde ana parçalar birlikte alındığında setin ${tl(cfg.threshold)} altındaki parçalarının tümü için bir kez ${tl(cfg.fee)} kargo ücreti alınır.`;

export const autoRuleSentence = () => ''; // lib/ui-money.js uyumluluğu

/**
 * Kayıtlı siparişin kargo dökümü (sipariş sayfası, müşteri e-postaları). items: [{ price|unit_price, qty|quantity, }].
 * Kurala göre yeniden hesaplanan toplam kayıtlı tutarla (orders.shipping) aynıysa { lineFees, autoFee } döner; değilse
 * (ayar sonradan değiştiyse ya da ürün silindiyse) null — o durumda tek "Kargo" satırı gösterilir.
 */
export function shippingSplit(items, storedShipping, cfg = CFG) {
  const lines = (Array.isArray(items) ? items : []).map((i, n) => ({
    sku: i.sku ?? n,
    price: Number(i.price ?? i.unit_price),
    qty: Number(i.qty ?? i.quantity),
  }));
  const s = shippingFor(lines, cfg);
  if (Math.round(s.total * 100) !== Math.round(Number(storedShipping || 0) * 100)) return null;
  return { lineFees: Math.round((s.total - s.auto.fee) * 100) / 100, autoFee: s.auto.fee, autoLines: s.auto.lines, set: s.sets > 0 };
}

/**
 * Kargo firmaları (müşteri seçmez; ürünün tedarikçisine göre satıcı belirler).
 * Logo dosyaları (resmi dosyalar; README.md "Kargo") public/kargo/ altına <id>.svg / .png / .webp adıyla konur; sunucu bileşenleri lib/carrier-logos.js ile
 * hangi dosyaların bulunduğunu belirleyip <Carriers logos={...}> bileşenine verir. Dosya yoksa ad rozeti gösterilir.
 */
export const CARRIERS = [
  { id: 'dhl', name: 'DHL' },
  { id: 'yurtici', name: 'Yurtiçi Kargo' },
  { id: 'aras', name: 'Aras Kargo' },
];
export const CARRIER_NOTE = 'Ürün tedarikçisine göre bu firmalardan biriyle gönderilir; kargo firması seçilemez.';

/**
 * Kargoya veriliş süresi (iş günü): "Ödemeniz onaylandıktan sonra siparişiniz 1–3 iş günü içinde kargoya verilir."
 * Emre'nin kararı (2026-12): 1–3 iş günü. KARGOYA_VERILIS_MIN / KARGOYA_VERILIS_MAX ile değiştirilebilir (geçersizse varsayılan).
 * Tarayıcı paketinde ortam değişkeni okunamazsa varsayılan kullanılır.
 */
const envOf = () => (typeof process !== 'undefined' && process.env ? process.env : {});
export function handlingDays(env = envOf()) {
  const int = (v, d) => {
    const n = Number(v);
    return v !== undefined && v !== null && String(v).trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 60 ? n : d;
  };
  const min = int(env.KARGOYA_VERILIS_MIN, 1);
  const max = int(env.KARGOYA_VERILIS_MAX, 3);
  return max >= min ? { min, max } : { min: 1, max: 3 };
}
export const HANDLING_DAYS = handlingDays();
/** "1–3 iş günü" (min = max ise "2 iş günü"). */
export const handlingText = (d = HANDLING_DAYS) => (d.min === d.max ? `${d.max} iş günü` : `${d.min}–${d.max} iş günü`);
export const handlingSentence = (d = HANDLING_DAYS) => `Ödemeniz onaylandıktan sonra siparişiniz ${handlingText(d)} içinde kargoya verilir.`;

/**
 * Kargo takip adresi şablonları. Takip numarası sona eklenir; şablonda "{no}" varsa onun yerine yazılır.
 * KARGO_TAKIP_URL_DHL / KARGO_TAKIP_URL_YURTICI / KARGO_TAKIP_URL_ARAS ile değiştirilebilir (yalnız https:// adresleri kabul edilir).
 */
export const TRACKING_URLS = {
  dhl: 'https://www.dhl.com/tr-tr/home/tracking/tracking-express.html?submit=1&tracking-id=',
  yurtici: 'https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=',
  aras: 'https://kargotakip.araskargo.com.tr/mainpage.aspx?code=',
};
export const carrierName = (id) => CARRIERS.find((c) => c.id === id)?.name || '';
export const isCarrier = (id) => CARRIERS.some((c) => c.id === id);

/** Takip bağlantısı; firma ya da numara yoksa/geçersizse boş döner. */
export function trackingUrl(carrier, no, env = envOf()) {
  if (!isCarrier(carrier)) return '';
  const n = String(no || '').trim();
  if (!/^[A-Za-z0-9\- ]{3,60}$/.test(n)) return '';
  const custom = env[`KARGO_TAKIP_URL_${String(carrier).toUpperCase()}`];
  const tpl = typeof custom === 'string' && /^https:\/\/[^\s"'<>]+$/.test(custom.trim()) ? custom.trim() : TRACKING_URLS[carrier];
  const code = encodeURIComponent(n.replace(/\s+/g, ''));
  return tpl.includes('{no}') ? tpl.replace('{no}', code) : tpl + code;
}

/**
 * Kargoda geçen süre (yapılandırılmış veri için). Satıcı tarafından verilmedi; 1–3 iş günü ihtiyatlı bir VARSAYIMDIR
 * (DHL / Yurtiçi / Aras yurt içi tipik süre). TESLIMAT_GUN ile değiştirilebilir ("1-3" ya da tek sayı "2"); geçersizse varsayılan.
 * Kargoya veriliş süresi yukarıdaki handlingDays (KARGOYA_VERILIS_MIN / KARGOYA_VERILIS_MAX) ile aynıdır. Günler iş günüdür.
 */
export const DEFAULT_HANDLING_DAYS = Object.freeze({ min: 1, max: 3 });
export const DEFAULT_TRANSIT_DAYS = Object.freeze({ min: 1, max: 3 });

/** "1-3", "1–3", "2" → { min, max } (0–30 gün, min ≤ max); geçersizse varsayılan. */
export function parseDayRange(v, def) {
  const m = /^\s*(\d{1,2})\s*(?:[-–]\s*(\d{1,2}))?\s*$/.exec(String(v ?? ''));
  if (!m) return { ...def };
  const min = Number(m[1]);
  const max = m[2] === undefined ? min : Number(m[2]);
  return min <= max && max <= 30 ? { min, max } : { ...def };
}

export function deliveryConfig(env = envOf()) {
  return { handling: handlingDays(env), transit: parseDayRange(env.TESLIMAT_GUN, DEFAULT_TRANSIT_DAYS) };
}
export const TRANSIT_DAYS = deliveryConfig().transit;
