// Dekamarine'de stokta olup sitede bulunmayan ürünleri bulur, ürün sayfalarını okur (günlük görev; Emre'nin kararı, 2026-12-31).
//   node scripts/deka-yeni.mjs [--en-cok 40] [--cikti /tmp/deka-yeni]
// Çıktı: yeni.json (yazım girdisi, tasarim/DEKA-YAZIM.md), yerler.txt. Veri dosyalarına yazmaz; ekleme scripts/deka-ekle.mjs ile.
// Dışarıda kalanlar: data/deka-urun.json'dakiler, data/deka-bekle.json'da bekletilenler, sitede başka kaynaktan satılan kodlar (Google
// beslemesindeki kodlar; Marintek kalır), fiyatsız ve fotoğrafsızlar. İstekler arası en az 3 sn.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import he from 'he';
import { listUrl, toListItem, validateListing, dekaDelay, DEKA_BASE } from '../lib/sync/deka.js';
import { SUBGROUPS } from '../lib/sync/subgroups.js';
import { validGtin } from '../lib/merchant-feed.js';

const arg = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const OUT = arg('--cikti', '/tmp/deka-yeni');
const MAX = Math.max(1, Math.min(60, Number(arg('--en-cok', 40)) || 40));
const HEAD = { 'user-agent': 'atalarmarine-sync/1.0 (+https://atalarmarine.com)' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function get(url, polite = true) {
  for (let i = 0; ; i++) {
    if (polite) await wait(Math.max(0, last + dekaDelay() - Date.now()));
    if (polite) last = Date.now();
    try {
      const r = await fetch(url, { headers: HEAD, signal: AbortSignal.timeout(60_000) });
      if (r.ok) return r;
      if ((r.status === 429 || r.status === 503) && i < 4) await wait(90_000);
      else if (i >= 4) throw new Error(`HTTP ${r.status} ${url.slice(0, 90)}`);
    } catch (e) {
      if (i >= 4) throw e;
      await wait(5000);
    }
  }
}
const json = async (f) => JSON.parse(await readFile(new URL(`../data/${f}`, import.meta.url), 'utf8'));
const text = (h) => he.decode(String(h || '').replace(/<(br|\/p|\/li|\/tr|\/h\d|\/div)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t\u00a0]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

/** Sayfadaki `var <ad> = {…}` nesnesi. */
export function scriptJson(html, name) {
  const i = html.indexOf(`var ${name} = `);
  if (i < 0) return null;
  const s = html.slice(html.indexOf('{', i));
  let depth = 0;
  let str = false;
  for (let k = 0; k < s.length; k++) {
    if (str) {
      if (s[k] === '\\') k++;
      else if (s[k] === '"') str = false;
    } else if (s[k] === '"') str = true;
    else if (s[k] === '{') depth++;
    else if (s[k] === '}' && --depth === 0) return JSON.parse(s.slice(0, k + 1));
  }
  return null;
}

/** Açıklama sekmesinin içi (id="divTabOzellikler"). */
function descBlock(s) {
  const a = s.indexOf('id="divTabOzellikler"');
  const b = a < 0 ? -1 : s.indexOf('<div class="urunTabAlt"', a);
  if (b < 0 || b - a > 400) return '';
  const start = s.indexOf('>', b) + 1;
  const re = /<\/?div\b[^>]*>/gi;
  re.lastIndex = start;
  let depth = 1;
  for (let m; (m = re.exec(s)); ) {
    depth += m[0][1] === '/' ? -1 : 1;
    if (!depth) return s.slice(start, m.index);
  }
  return '';
}

const raw = new Map();
let total = 0;
for (let n = 1, pages = 1; n <= pages; n++) {
  const j = await (await get(listUrl(n))).json();
  total = Number(j.totalProductCount);
  pages = Math.min(200, Math.ceil(total / 100));
  for (const p of j.products || []) raw.set(p.productId, p);
}
const items = [...raw.values()].map(toListItem).filter(Boolean);
validateListing(items, total);
// --dene KOD,KOD: verilen kodlar sitede yokmuş gibi okunur (yalnız betiği denemek için).
const dene = new Set(String(arg('--dene', '')).split(',').filter(Boolean));
const [urun, bekle, kategori] = await Promise.all([json('deka-urun.json'), json('deka-bekle.json'), json('deka-kategori.json')]);
const feed = await (await get(arg('--besleme', 'https://atalarmarine.com/feed/google.xml'), false)).text();
const site = new Set([...feed.matchAll(/<g:id>(?:<!\[CDATA\[)?([^<\]]+)/g)].map((m) => he.decode(m[1]).trim().toUpperCase()));
if (site.size < 5000) throw new Error(`site beslemesi eksik okundu (${site.size} kod)`);
const count = new Map();
for (const i of items) count.set(i.code, (count.get(i.code) || 0) + 1);
const fresh = items.filter((i) => i.inStock && i.code && (dene.has(i.code) || (!urun[i.code] && !bekle[i.code] && !site.has(i.code.toUpperCase()))));
const photo = (p) => /\/59002\//.test(p.imageThumbPath || '') && !/resimyok|noimage/i.test(p.imageThumbPath);
const ok = fresh.filter((i) => count.get(i.code) === 1 && photo(raw.get(i.id)));
const pick = ok.sort((a, b) => b.price - a.price).slice(0, MAX);
let next = Math.max(-1, ...Object.values(urun).map((p) => Number(/^d(\d+)$/.exec(p.aile)?.[1] ?? -1))) + 1;
const out = [];
for (const i of pick) {
  const p = raw.get(i.id);
  const html = await (await get(i.url)).text();
  const d = scriptJson(html, 'productDetailModel');
  if (!d || Number(d.productId) !== i.id) {
    console.log(`UYARI ${i.code}: ürün sayfası okunamadı`);
    continue;
  }
  const foto = [...new Set((d.productImages || []).filter((x) => x?.active !== false).sort((a, b) => (a.imageOrder || 0) - (b.imageOrder || 0)).map((x) => String(x.bigImagePath || '')))].filter((u) => /^https:\/\/static\.ticimax\.cloud\/59002\/.+\.(jpe?g|png|webp|gif)$/i.test(u)).slice(0, 8);
  const desc = descBlock(html);
  out.push({ aile: `d${String(next++).padStart(4, '0')}`, yer: kategori[p.categoryId] || '', marka: p.brand || '', kategori: text(p.category), stok: i.stock, urunler: [{ kod: i.code, id: i.id, ad: i.name, bilgi: text(desc).slice(0, 1500), barkod: validGtin(String(d.product?.barkod || '').trim()) || undefined, foto }] });
}
await mkdir(OUT, { recursive: true });
await writeFile(`${OUT}/yeni.json`, JSON.stringify(out, null, 1));
await writeFile(`${OUT}/yerler.txt`, Object.entries(SUBGROUPS).filter(([g]) => g.startsWith('tekne-') || ['deniz-motoru', 'sisme-bot'].includes(g)).flatMap(([g, l]) => l.map((s) => `${g}/${s.slug} | ${s.name}`)).join('\n') + '\n');
console.log(`liste ${items.length}, stokta ${items.filter((i) => i.inStock).length}; sitede olmayan ${fresh.length} (fotoğraflı ${ok.length}); okunan ${out.length}; bekletilen kod ${Object.keys(bekle).length}`);
