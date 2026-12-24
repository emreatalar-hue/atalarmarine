// Mükerrer ürün denetiminin karşılaştırma anahtarları (kod, ad, marka + model): lib/sync/marintek-apply.js ve lib/sync/teklif.js kullanır.
// Saf işlevlerdir; birim testleri doğrular.
const ascii = (s) => String(s || '').replace(/ı/g, 'i').replace(/İ/g, 'I').normalize('NFD').replace(/[̀-ͯ]/g, '');
const norm = (s) => ascii(s).toLowerCase().replace(/[^a-z0-9]/g, '');

// Tedarikçilerin ürün kodlarına eklediği önekler/sonekler (ZENTRAGM3BP, BATIVapor, GM3BPATALAR ...).
const AFFIX = /^(?:BATI|ZENTRA|ATALAR|PRS|ARN)+|ATALAR$/;
export function skuKey(sku) {
  const k = norm(sku).toUpperCase().replace(AFFIX, '').replace(AFFIX, '');
  return k.length >= 3 ? k : '';
}

export const nameKey = (name) => norm(name);

// Yalnızca birimden oluşan parçalar (15hp, 200mm, 3.75kva) model kodu sayılmaz.
const UNIT = /^\d+(?:hp|bg|kw|kva|w|v|mm|cm|mt|m|lt|l|kg|g|gr|gb|tb|mb|ah|mah|wh|cc|inc|inch|bar|rpm|hz|mhz|ghz|ms|mp|p|k|pcs|u|lu|li|lik|x)$/;
// Model kodu olmayan standart terimler (bellek türü, kablo kategorisi, koruma sınıfı, işlemci ailesi ...).
const STOP = /^(?:ddr\d|lpddr\d|gddr\d|cat\d+[a-z]?|ip\d\d|usb\d+|wifi\d|rj\d\d|hdmi\d+|pcie\d|m2|i[3579]\d{3,5}[a-z]*|ryzen\d|\d+p)$/;

/** Marka + ürün adındaki model kodları (hem harf hem rakam içeren parçalar). Model kodu yoksa boş döner. */
export function modelKey(brand, name) {
  const tokens = new Set();
  for (const raw of ascii(name).toLowerCase().split(/[^a-z0-9.\-/]+/)) {
    const t = raw.replace(/[.\-/]/g, '');
    if (t.length >= 3 && /[a-z]/.test(t) && /\d/.test(t) && !UNIT.test(t) && !STOP.test(t)) tokens.add(t);
  }
  if (!tokens.size) return '';
  const b = norm(brand) || norm(String(name).split(/\s+/)[0]);
  return `${b}:${[...tokens].sort().join(',')}`;
}
