// Marintek kaynağındaki kesin yazım hataları (saf). Yalnız tek doğru yazımı olan sözcükler durur (Emre'nin kararı, 2026-12-26: emin olunmayan
// değişmez). Kaynak metnin kendisi (source_desc_html) değişmez; düzeltme gösterilen ada, özelliklere ve kendi metnimize uygulanır.
const PAIRS = [
  ['gööme', 'gömme'], ['egzost', 'egzoz'], ['çelilk', 'çelik'], ['plasitk', 'plastik'], ['soufhco', 'southco'], ['paserella', 'pasarella'], ['fıçası', 'fırçası'], ['aluminyum', 'alüminyum'],
  ['cunningam', 'cunningham'], ['makinası', 'makinesi'], ['orjinal', 'orijinal'], ['altenatör', 'alternatör'], ['komresör', 'kompresör'], ['motaj', 'montaj'], ['ükseklik', 'yükseklik'], ['yükselik', 'yükseklik'],
  ['sınfı', 'sınıfı'], ['mimimum', 'minimum'], ['şanjmanlar', 'şanzımanlar'], ['şanjman', 'şanzıman'], ['şazıman', 'şanzıman'], ['şazıjman', 'şanzıman'], ['connections', 'bağlantılar'], ['konnektöru', 'konnektörü'],
  ['herbiri', 'her biri'], ['sualtı', 'su altı'],
];
const low = (s) => s.toLocaleLowerCase('tr-TR');
const MAP = new Map(PAIRS);
const WORD = new RegExp(`(?<!\\p{L})(${PAIRS.flatMap(([a]) => [a, a.toLocaleUpperCase('tr-TR'), a.charAt(0).toLocaleUpperCase('tr-TR') + a.slice(1), a.toUpperCase(), a.charAt(0).toUpperCase() + a.slice(1)]).join('|')})(?![\\p{L}\\p{M}])`, 'gu');

export function yazim(input) {
  return String(input ?? '')
    .normalize('NFC')
    .replace(WORD, (w) => {
      const fix = MAP.get(low(w)) || MAP.get(w.toLowerCase());
      if (!fix) return w;
      if (w.length > 1 && w === w.toLocaleUpperCase('tr-TR')) return fix.toLocaleUpperCase('tr-TR');
      return w[0] === w[0].toLocaleLowerCase('tr-TR') ? fix : fix.charAt(0).toLocaleUpperCase('tr-TR') + fix.slice(1);
    })
    .replace(/(?<!\p{L})(?:A[Iıİi]S[Iıİi]|AIS)\s?(?=3(?:04|16))/gu, (m) => (/\s$/.test(m) ? 'AISI ' : 'AISI'))
    .replace(/(\p{Ll}{2}),(?=\p{L}{2})/gu, '$1, ')
    // Marka ve model yazımları: ürünlerin çoğunda kullanılan doğru biçim.
    .replace(/(\d)\/V\b/g, '$1 V').replace(/\bMinnkota\b/g, 'Minn Kota').replace(/\bMC² X\b/g, 'MC²X').replace(/\bPc Usb\b/g, 'PC USB');
}

/** Taranmış ürünün yazımı düzeltilmiş kopyası (başlık, açıklama satırları, özellikler). Kod, adres ve fiyat değişmez. */
export const yazimUrun = (p) => {
  const pair = (list) => (list || []).map(([k, v]) => [yazim(k), yazim(v)]);
  return { ...p, title: p.title && yazim(p.title), props: pair(p.props), desc: Array.isArray(p.desc) ? p.desc.map(yazim) : p.desc, variants: (p.variants || []).map((v) => ({ ...v, attrs: pair(v.attrs) })) };
};
