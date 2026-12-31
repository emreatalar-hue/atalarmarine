// Yazılan yeni Dekamarine ürünlerini denetler; --yaz ile veri dosyalarına ekler (günlük görev; kurallar tasarim/DEKA-YAZIM.md).
//   node scripts/deka-ekle.mjs [/tmp/deka-yeni] [--yaz]
// Girdi: yeni.json (scripts/deka-yeni.mjs) ve yazilan.json ({ urun, metin, atla }). HATA varsa hiçbir şey yazılmaz.
// "atla" kodları gerekçesiyle data/deka-bekle.json'a eklenir, bir daha önerilmez.
import { readFile, writeFile } from 'node:fs/promises';
import { SUBGROUPS } from '../lib/sync/subgroups.js';

const DIR = process.argv.slice(2).find((a) => !a.startsWith('--')) || '/tmp/deka-yeni';
const data = (f) => new URL(`../data/${f}`, import.meta.url);
const read = async (f) => JSON.parse(await readFile(f, 'utf8'));
const save = (f, o) => writeFile(f, `{\n${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`);
const [parti, O, urun, bekle] = await Promise.all([read(`${DIR}/yeni.json`), read(`${DIR}/yazilan.json`), read(data('deka-urun.json')), read(data('deka-bekle.json'))]);
const metinF = data('urun-metin/deka/99.json');
const metin = await read(metinF).catch(() => ({}));

const METRE = 'Fiyat 1 metre içindir; almak istediğiniz uzunluğu metre olarak adet kutusuna yazın. Sepete en çok 200 metre, stok daha azsa stoktaki kadarı eklenir.';
const BAN = /—|kaynakta|kaynak (?:yalnız|metn|bilgi|diyor)|elimizdeki|ürün bilgisinde|(?:^|\s)ailedeki|kavelet|lumboz|boyler|evye|% \d|\d (?:lt|gr)(?=\W|$)|seçerken|seçim yaparken|dikkat edilmesi gereken|dekamarin|deka marin|marintek|<[a-z/]|(?:^|\s)ideal|mükemmel|vazgeçilmez|en iyi|kaliteli|ücretsiz|kargo|ne işe yarar/;
const low = (s) => String(s).toLocaleLowerCase('tr');
const nums = (s) => [...String(s).matchAll(/\d+(?:[.,]\d+)*/g)].map((m) => m[0]);
const forms = (n) => [n.replace(/,/g, '.'), n.replace(/\./g, '').replace(/,/g, '.'), n.replace(/,/g, '')].map((x) => (/^\d+(\.\d+)?$/.test(x) ? String(Number(x)) : x));
const numSet = (s) => new Set(nums(s).flatMap((n) => [...forms(n), ...n.split(/[.,]/).map((x) => String(Number(x)))]));
const foreign = (s, src) => nums(s).filter((n) => !forms(n).some((x) => src.has(x)));
const words = (s) => low(s).match(/[\p{L}\p{N}]+/gu) || [];

const err = [];
const names = new Set(Object.values(urun).map((p) => low(p.ad)));
const add = {};
const addText = {};
for (const x of parti) {
  const src = numSet(x.urunler.map((u) => `${u.ad} ${u.bilgi || ''} ${u.kod}`).join(' '));
  const srcText = x.urunler.map((u) => `${u.ad} ${u.bilgi || ''}`).join(' ');
  let live = 0;
  let metre = false;
  for (const u of x.urunler) {
    if (O.atla?.[u.kod]) continue;
    const o = O.urun?.[u.kod];
    if (!o) {
      err.push(`${u.kod}: ürün yazılmamış ("urun" ya da "atla")`);
      continue;
    }
    live++;
    if (urun[u.kod]) err.push(`${u.kod}: zaten sitede`);
    if (!o.ad || o.ad.length < 8 || o.ad.length > 130 || /\s{2,}/.test(o.ad) || BAN.test(low(o.ad))) err.push(`${u.kod}: ad bozuk: ${o.ad}`);
    if (names.has(low(o.ad))) err.push(`${u.kod}: aynı ad sitede var: ${o.ad}`);
    names.add(low(o.ad));
    if (typeof o.marka !== 'string') err.push(`${u.kod}: marka alanı yok (markasızsa boş dize)`);
    const [g, a] = String(o.yer || x.yer).split('/');
    if (!SUBGROUPS[g]?.some((s) => s.slug === a)) err.push(`${u.kod}: yer geçersiz: ${o.yer || x.yer}`);
    const f = foreign(o.ad, src);
    if (f.length) err.push(`${u.kod}: adda kaynakta olmayan sayı ${f}`);
    const oz = o.ozellik || {};
    if (Object.keys(oz).length > 9) err.push(`${u.kod}: özellik sayısı 9'u geçiyor`);
    for (const [k, v] of Object.entries(oz)) {
      if (typeof v !== 'string' || !v.trim()) err.push(`${u.kod}: ${k} boş`);
      else if (k !== 'Satış birimi' && foreign(v, src).length) err.push(`${u.kod}: ${k}=${v} kaynakta yok`);
    }
    if (oz['Satış birimi']) metre = true;
    if (!u.foto?.length) err.push(`${u.kod}: fotoğraf yok`);
    add[u.kod] = { id: u.id, ad: o.ad, marka: o.marka, grup: g, alt: a, aile: x.aile, foto: Array.isArray(o.foto) ? o.foto.map((i) => u.foto[i]).filter(Boolean) : u.foto, ...(u.barkod ? { barkod: u.barkod } : {}), ...(Object.keys(oz).length ? { ozellik: oz } : {}) };
  }
  if (!live) continue;
  const t = O.metin?.[x.aile];
  if (!t || !t.ozet || !t.baslik || !t.yer || !Array.isArray(t.soru)) {
    err.push(`${x.aile}: metin eksik`);
    continue;
  }
  const yer = t.yer.replace(METRE, '').trim();
  if (metre !== t.yer.startsWith(METRE)) err.push(`${x.aile}: "Satış birimi: 1 metre" ile metre cümlesi birlikte olmalı`);
  if (t.ozet.length < 60 || t.ozet.length > 200) err.push(`${x.aile}: özet ${t.ozet.length} karakter (60-200)`);
  if (yer.length < 130 || yer.length > 560) err.push(`${x.aile}: yer ${yer.length} karakter (130-560)`);
  if (t.soru.length < 1 || t.soru.length > 3 || t.soru.some((q) => q.length !== 2 || !q[0].endsWith('?') || !q[1])) err.push(`${x.aile}: soru biçimi`);
  const T = [t.ozet, t.baslik, yer, ...t.soru.flat()].join(' ');
  const b = low(T).match(BAN);
  if (b) err.push(`${x.aile}: yasak ifade "${b[0]}"`);
  const f = foreign(T, src).filter((n) => !/^[1-4]$/.test(n));
  if (f.length) err.push(`${x.aile}: metinde kaynakta olmayan sayı ${f}`);
  const w = words(srcText);
  const grams = new Set(w.slice(6).map((_, i) => w.slice(i, i + 7).join(' ')));
  const v = words(T);
  const copy = v.slice(6).map((_, i) => v.slice(i, i + 7).join(' ')).find((g) => grams.has(g));
  if (copy) err.push(`${x.aile}: kaynaktan kopya "${copy}"`);
  addText[x.aile] = { ozet: t.ozet, baslik: t.baslik, yer: t.yer, soru: t.soru };
}
for (const e of err) console.log(`HATA ${e}`);
console.log(`${err.length} hata; ${Object.keys(add).length} ürün, ${Object.keys(addText).length} metin, atlanan ${Object.keys(O.atla || {}).length}`);
if (err.length) process.exitCode = 1;
else if (process.argv.includes('--yaz')) {
  await save(data('deka-urun.json'), { ...urun, ...add });
  if (Object.keys(addText).length) await save(metinF, { ...metin, ...addText });
  const today = new Date().toISOString().slice(0, 10);
  await save(data('deka-bekle.json'), { ...bekle, ...Object.fromEntries(Object.entries(O.atla || {}).map(([k, v]) => [k, `${v} (${today})`])) });
  console.log('data/deka-urun.json, data/urun-metin/deka/99.json, data/deka-bekle.json yazıldı.');
}
