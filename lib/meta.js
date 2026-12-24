// Ürün açıklamalarından düz metin satırları ve meta açıklaması (veritabanına bağlanmaz; testler doğrudan kullanır).
import he from 'he';
import sanitizeHtml from 'sanitize-html';

export const META_MAX = 155;
// batiteknoloji.com açıklamalarındaki etiketler (büyük/küçük harf duyarlı; "Alt kategori:" gibi ifadeler etiket sayılmaz).
const LABEL = /(?:Ürün\s*Adı|ÜRÜN\s*ADI|Kategori|KATEGOR[İI])\s*:/g;
const LABEL_LINE = /^(?:Ürün\s*Adı|ÜRÜN\s*ADI|Kategori|KATEGOR[İI])\s*:/;
// sanitize-html: tüm etiketler atılır, metin kaçırılır ("<" → "&lt;"); script/style/textarea/option/noscript içeriği de atılır.
const STRIP = { allowedTags: [], allowedAttributes: {} };
const NON_TEXT = /<(script|style|textarea|option|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const COMMENT = /<!--[\s\S]*?-->/g;
// Satır sonu olan etiketler (açılış ve kapanış) ve hücre etiketleri (boşluk). [^>] satır sonunu da kapsar: çok satırlı etiketler de yakalanır.
const BLOCK = /<\/?(?:p|div|li|ul|ol|dl|dt|dd|h[1-6]|tr|table|thead|tbody|tfoot|caption|blockquote|pre|section|article|header|footer|aside|nav|figure|figcaption|hr|br)\b[^>]*>/gi;
const CELL = /<\/?(?:td|th)\b[^>]*>/gi;

/**
 * Satırlara ayrılmış, etiketleri atılmış ve HTML için kaçırılmış metin. Önce tüm metin temizlenir, sonra bölünür:
 * blok etiketleri satır sonu, tablo hücreleri boşluk olur; kalan (satır içi) etiketler ve yorumlar çok satırlı olsalar da
 * bütünüyle atılır. Yalnız gerçek etiketler atılır: metindeki "<" / ">" korunur. Etiket ("Kategori:") satır başında
 * değilse ve önceki kelimeye bitişikse (satır sonu silinmiş: "…DF333Kategori:") yeni satıra alınır.
 */
function sanitizedLines(input) {
  const marked = String(input || '')
    .replace(NON_TEXT, ' ')
    .replace(COMMENT, ' ')
    .replace(BLOCK, '\n')
    .replace(CELL, ' ')
    .replace(/\r\n?/g, '\n');
  return sanitizeHtml(marked, STRIP)
    .replace(LABEL, (m, at, str) => (at > 0 && /\S/.test(str[at - 1]) ? `\n${m}` : m))
    .split('\n')
    .map((l) => l.replace(/[ \t\f\v\u00a0]+/g, ' ').trim())
    .filter(Boolean);
}

/** Düz metin satırları (HTML karakter kodları çözülmüş). */
export const htmlToLines = (input) => sanitizedLines(input).map((l) => he.decode(l));

/** Açıklamayı satır sonları <br> olarak korunmuş tek paragraf HTML'e çevirir (boşsa ''). */
export function linesToHtml(input) {
  const lines = sanitizedLines(input);
  return lines.length ? `<p>${lines.join('<br>')}</p>` : '';
}

/** Metni kelime sınırında en çok `max` karaktere kısaltır; kısaltılırsa "…" ile biter. */
export function clip(text, max = META_MAX) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const room = s.slice(0, max - 1); // "…" için bir karakter ayrılır
  const space = s[max - 1] === ' ' ? room.length : room.lastIndexOf(' ');
  const base = (space > 0 ? room.slice(0, space) : room).replace(/[\s,;:.\-–—]+$/, '');
  return `${base}…`;
}

const TAIL = 'KDV dahil fiyat, stok durumu ve teknik özellikler.';
const TAIL_QUOTE = 'Fiyat teklifi, teknik özellikler ve uygun şaft bilgisi.';
const GROW = [' Atalar Marine ürün sayfasında inceleyin.', ' Kargo koşulları Atalar Marine ürün sayfasında.'];
/**
 * Ürün sayfasının meta açıklaması: çeşitle tam ad + ürün kodu + kısa özet + kapanış cümlesi. Ad ve kod kısaltılmaz (aynı ailenin çeşitleri ve
 * aynı adlı ürünler ayrı açıklama alır); özet kalan yere sığdığı kadar yazılır. Hedef 110–160 karakter. Fiyat rakamı yazılmaz. quote:
 * fiyatsız ürün (fiyat teklifi). code: gösterilen ürün kodu.
 */
export function productPageDescription({ name, sku, short_html, description_html, quote = false, code = sku } = {}, max = 160) {
  const pick = (html) => htmlToLines(html).filter((l) => !LABEL_LINE.test(l)).join(' ');
  const n = String(name || '').replace(/\s+/g, ' ').trim();
  const c = String(code || '').trim();
  const head = n + (c && !n.toLocaleLowerCase('tr-TR').includes(c.toLocaleLowerCase('tr-TR')) ? ` (${c})` : '') + (/[.!?]$/.test(n) && !c ? '' : '.');
  const tail = quote ? TAIL_QUOTE : TAIL;
  const short0 = quote ? 'Fiyat teklifi alın.' : 'KDV dahil fiyat, stok ve teknik özellikler.';
  // Özet yalnız ad ve koddan oluşuyorsa genel seçim cümlesi ("Seçerken" bölümü) kullanılır.
  const short = pick(short_html);
  const lines = htmlToLines(description_html);
  const i = lines.indexOf('Seçerken');
  const text = !short || (c && short.includes(`ürün kodu ${c}`)) || short.startsWith(n) ? (i >= 0 ? lines[i + 1] || '' : lines.find((l) => l.length > 30 && !LABEL_LINE.test(l)) || '') : short;
  // "Marka tür: boyu 15 cm, ağırlığı 56 g" → yalnız değerler (marka ve tür zaten adda).
  const bare = /^[^:.]{2,50}: (?=\p{Ll})/u.test(text) ? text.replace(/^[^:]*: /, '').replace(/^\p{Ll}/u, (x) => x.toLocaleUpperCase('tr-TR')) : text;
  let out = '';
  // Önce bütün cümle (gerekirse kısa kapanışla), sonra virgülden kesme, en son kelimeden kesme.
  for (const t of [tail, short0]) {
    const room = max - head.length - t.length - 2;
    if (bare && bare.length <= room) out = [head, /[.!?…]$/.test(bare) ? bare : `${bare}.`, t].join(' ');
    if (out && out.length <= max) break;
    out = '';
  }
  if (!out) {
    const room = max - head.length - short0.length - 2;
    const cut = bare.slice(0, Math.max(0, room - 1)).lastIndexOf(', ');
    const mid = bare === text ? (room >= 45 ? clip(bare, room) : '') : cut >= 8 ? `${bare.slice(0, cut)}.` : '';
    out = [head, mid, mid ? short0 : tail].filter(Boolean).join(' ');
  }
  if (out.length > max) out = `${head} ${quote ? 'Fiyat teklifi alın.' : 'KDV dahil fiyat ve stok.'}`;
  for (const g of GROW) if (out.length < 110 && out.length + g.length <= max) out += g;
  return out;
}

/**
 * Ürün meta açıklaması (description, og, twitter): kısa açıklama, yoksa uzun açıklama; "Ürün Adı:" ve "Kategori:"
 * satırları atılır. Metin kalmazsa "{ad}, KDV dahil fiyat".
 */
export function productMetaDescription({ name, short_html, description_html } = {}, max = META_MAX) {
  const pick = (html) => htmlToLines(html).filter((l) => !LABEL_LINE.test(l)).join(' ');
  const text = pick(short_html) || pick(description_html);
  return clip(text || `${String(name || '').trim()}, KDV dahil fiyat`, max);
}
