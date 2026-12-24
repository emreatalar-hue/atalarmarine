// Düz metin ve Türkçe fiyat okuma yardımcıları (saf).
const round2 = (n) => Math.round(n * 100) / 100;

export function parseTrPrice(s) {
  const m = String(s || '').replace(/&nbsp;|\u00a0/g, ' ').match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/); // binlik ayraçlı ("10.296,00") ya da ayraçsız ("1234,00")
  if (!m) return null;
  const n = Number(m[0].replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? round2(n) : null;
}

// HTML varlıkları (büyük/küçük harf duyarlı; &Uuml; → Ü).
const NAMED = {
  amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—', times: '×', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…',
  ccedil: 'ç', Ccedil: 'Ç', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', Uuml: 'Ü', iacute: 'í', Iacute: 'Í', acirc: 'â', Acirc: 'Â', icirc: 'î', ucirc: 'û', deg: '°',
};
const cp = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
/** Düz metin: etiketler atılır, varlıklar çözülür, boşluklar sadeleşir. */
export const text = (s) =>
  String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => cp(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => cp(parseInt(n, 16)))
    .replace(/&([a-zA-Z]+);/g, (m, n) => NAMED[n] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
