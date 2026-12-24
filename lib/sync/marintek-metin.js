// Marintek ürünlerinin sitede gösterilen metni: tedarikçinin cümleleri yayınlanmaz. Kaynaktan yalnız olgular (ölçü, güç, malzeme gibi
// "Ad: değer" satırları, çeşit özellikleri, uyum bilgisi) alınır; cümleler bu dosyada kurulur. Özgün yazılmış metin (data/urun-metin ya da
// lib/rewrite.js) varsa bunun yerine o gösterilir. Saf modül.
import { fixDots } from './marintek.js';
import { subgroupName } from './subgroups.js';
import groups from './groups.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const GROUP = Object.fromEntries(groups.map((g) => [g.slug, g.name]));
const pick = (list, key) => {
  let h = 7;
  for (const c of String(key)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return list[h % list.length];
};
const low = (s) => String(s || '').toLocaleLowerCase('tr-TR');
const cap = (s) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);
const tidy = (s) => fixDots(String(s || '')).replace(/^(?:[•·▪●*]|[-–]\s|o\s(?=[A-ZÇĞİÖŞÜ\d]))\s*/u, '').replace(/\s+([.,;:])/g, '$1').replace(/\s+/g, ' ').trim();

const LABEL_NO = /^(not|uyarı|dikkat|başlıca|özellik|teknik|örnek|bkz|http)/i;
/** "Ad: değer" satırı → [ad, değer] ya da null. */
export function factLine(line) {
  const m = /^([^:.!?]{2,38}):\s*(\S.{0,88})$/u.exec(tidy(line));
  if (!m || LABEL_NO.test(m[1]) || /^\d/.test(m[1]) || /[.!?]\s+\S/.test(m[2])) return null;
  const v = m[2].replace(/[.;,]$/, '').trim();
  return v && m[1].split(' ').length <= 5 ? [cap(m[1].trim()), v] : null;
}

/** Üründen olgular: { specs: [[ad, değer]], fit: [uyum satırı], points: [kısa özellik] } (tekrarsız). */
export function marintekFacts(p, v) {
  const specs = new Map();
  const add = (k, x) => {
    const raw = String(k).trim();
    const key = cap(raw.length > 3 && raw === raw.toLocaleUpperCase('tr-TR') && /\p{L}{4}/u.test(raw) ? low(raw).replace(/\(([^)]*)\)/g, (m) => m.toLowerCase()) : raw);
    const id = key.toLocaleLowerCase('tr-TR');
    if (key && x && ![...specs.keys()].some((q) => q.toLocaleLowerCase('tr-TR') === id)) specs.set(key, String(x).trim());
  };
  for (const [k, x] of [...(v.attrs || []), ...(p.props || [])]) add(k, x);
  const fit = [];
  const points = [];
  for (const raw of p.desc || []) {
    const f = factLine(raw);
    if (f) {
      if (specs.size < 24) add(f[0], f[1]);
      continue;
    }
    const t = tidy(raw).replace(/[.]$/, '');
    const words = t.split(' ').length;
    if (t.length <= 100 && /\b(serisi|seri|model\w*|için|uyumlu)$/iu.test(t) && /\d/.test(t)) fit.push(cap(t));
    else if (!/[.!?]\s*$/.test(raw) && t.length >= 6 && t.length <= 52 && words <= 7 && !/[:.!?]/.test(t) && !/(dır|dir|dur|dür|tır|tir|tur|tür|ır|ir|ar|er)$/iu.test(t)) points.push(cap(t));
  }
  const uniq = (a, n) => [...new Set(a)].slice(0, n);
  return { specs: [...specs], fit: uniq(fit, 5), points: uniq(points, 6) };
}

/** Sitede gösterilen metin: { html, short }. */
export function marintekText(p, v, name, place) {
  const { specs, fit, points } = marintekFacts(p, v);
  const cat = GROUP[place.group] || 'Denizcilik';
  const sub = place.subgroup && place.subgroup !== 'diger' ? subgroupName(place.group, place.subgroup) : null;
  const where = sub && sub !== cat ? `${cat} bölümünün “${sub}” grubunda` : `${cat} bölümünde`;
  const brand = String(p.brand || '').trim();
  const lead = specs.filter(([k, x]) => x.length <= 28 && !/renk|dahil|kutu/i.test(k)).slice(0, 3).map(([k, x]) => `${k.toLocaleLowerCase('tr-TR')} ${x}`);
  const named = brand && low(name).startsWith(low(brand));
  const intro = pick(
    brand && !named ? [`${name}, ${brand} markasının ürünüdür ve ${where} yer alır.`, `${name}, ${where} listelenir; üreticisi ${brand}.`] : [`${name}, ${where} yer alır.`, `${name}, ${where} listelenir.`],
    v.sku
  );
  const nums = lead.length ? pick([`Öne çıkan değerler: ${lead.join(', ')}.`, `Seçim yaparken bakılacak ilk değerler: ${lead.join(', ')}.`, `Kısaca: ${lead.join(', ')}.`], `${v.sku}n`) : '';
  const check = fit.length
    ? 'Sipariş vermeden önce teknenizdeki parçanın marka ve model numarasını aşağıdaki uyum bilgisiyle karşılaştırın.'
    : pick(['Ölçü ya da uyum konusunda emin değilseniz ürün koduyla bize yazın; birlikte bakalım.', 'Teknenizdeki mevcut parçanın ölçüsünü ya da kodunu iletirseniz uygunluğunu birlikte denetleriz.', 'Montaj yerinizin ölçüsünü almadan sipariş vermeyin; kararsız kalırsanız ürün kodunu bize iletin.'], `${v.sku}c`);
  let html = `<p>${esc([intro, nums].filter(Boolean).join(' '))}</p><p>${esc(check)}</p>`;
  if (fit.length) html += `<h2>Uyum bilgisi</h2><ul>${fit.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const own = points.filter((x) => !low(name).includes(low(x)) && !low(x).includes(low(name)));
  if (own.length) html += `<h2>Öne çıkanlar</h2><ul>${own.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const short = `<p>${esc([`${brand && !low(sub || cat).includes(low(brand)) ? `${brand} ` : ''}${low(sub || cat)}`, lead.join(', ')].filter(Boolean).map((x, i) => (i ? x : cap(x))).join(': '))}.</p>`;
  return { html, short, specs };
}
