// Üretici bilgi siteleri (Emre'nin kararı, 2026-12-24): Sublue ürünlerinde sublue.com.tr, ePropulsion ürünlerinde epropulsionmotor.com
// sayfasına "ayrıntılı bilgi" bağlantısı verilir. Model sayfası bilinmiyorsa sitenin ana sayfası kullanılır. Saf modül.
const SUBLUE = [
  [/vapor/i, 'vapor'], [/navbow/i, 'navbow'], [/mix\s*pro/i, 'whiteshark-mixpro'], [/\bmix\b/i, 'sublue-mix'], [/hagul/i, 'hagul'],
];
const EPRO = [
  [/navy.*gaz/i, 'navy-gaz-kolu'], [/navy.*yeke/i, 'navy-yeke-kolu'], [/navy.*(batarya|akü)/i, 'navy-batarya'],
  [/spirit.*çanta/i, 'spirit-tasima-cantasi'], [/12 ?v/i, 'spirit-sarj-12v'], [/şarj/i, 'spirit-sarj-220v'], [/yedek batarya/i, 'spirit-plus-batarya'],
  [/spirit 2/i, 'spirit-2'], [/evo/i, 'spirit-1-evo'], [/plus/i, 'spirit-1-plus'], [/spirit 1/i, 'spirit-1'], [/elite/i, 'elite'], [/swimn/i, 'swimn-s1'],
  [/\bx12\b/i, 'x12'], [/\bx20\b/i, 'x20'], [/\bx40\b/i, 'x40'], [/vaquita/i, 'vaquita'],
];
const find = (list, name) => list.find(([re]) => re.test(name))?.[1] || '';

/** { href, label, site } ya da null. */
export function infoLink(p) {
  const brand = String(p?.brand || '').toLowerCase();
  const name = String(p?.name || '');
  if (brand === 'sublue') {
    const s = find(SUBLUE, name);
    return { site: 'sublue.com.tr', label: 'Ayrıntılı bilgi: sublue.com.tr', href: s ? `https://sublue.com.tr/${s}/` : 'https://sublue.com.tr/' };
  }
  if (brand === 'epropulsion') {
    // Güneş paneli ve Navy şarjının kendi sayfası yok.
    const s = /güneş|navy.*şarj/i.test(name) ? '' : find(EPRO, name);
    return { site: 'epropulsionmotor.com', label: 'Ayrıntılı bilgi: epropulsionmotor.com', href: s ? `https://epropulsionmotor.com/urun/${s}` : 'https://epropulsionmotor.com/' };
  }
  return null;
}

const isXSeries = (p) => /^epropulsion x(12|20|40)\b/i.test(String(p?.name || ''));

/** Tek başına çalışmayan ürünün fiyatının yanında ve sepette yazan not (ePropulsion X serisi motorlar); gerekmiyorsa ''. */
export const excludedNote = (p) => (isXSeries(p) ? 'Batarya, gaz kolu, ekran ve şarj cihazı fiyata dahil değildir. Pervaneyi siparişte teyit edin.' : '');
/** Ürün kutusundaki kısa özellik notu: "12 kW, batarya ayrı"; diğer ürünlerde ''. */
export const excludedShort = (p) => (isXSeries(p) ? `${[].concat(p?.attrs?.['Güç'] || []).concat('').join('')}, batarya ayrı`.replace(/^, b/, 'B') : '');

/**
 * Teslim tarihi siparişte teyit edilen ürünler: Highfield botlar (tedarikçi notu "teslim tarihini teyit alınız") ve ePropulsion X serisi
 * (mağazada aynı gün kargo yok, şaft boyu siparişte seçilir). Sabit kargo tarihi yazılmaz.
 */
export const confirmDelivery = (p) => String(p?.brand || '').toLowerCase() === 'highfield' || /^highfield\b/i.test(String(p?.name || '')) || isXSeries(p);
