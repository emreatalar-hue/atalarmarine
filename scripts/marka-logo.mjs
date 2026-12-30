// Yeni gelen markaların logosu: canlı /markalar sayfasında yazıyla görünen markaları bulur, marintek.store marka sayfasında logosu varsa
// indirir ve site ölçüsüne (440 x 200, beyaz zemin) getirir. data/marka-logosuz.json'dakiler (daha önce aranıp bulunamayanlar) atlanır.
// Kullanım: node scripts/marka-logo.mjs            yalnız listeler
//           node scripts/marka-logo.mjs --indir    logoları public/ana/marka altına yazar (yayından önce gözle bakılır)
//           node scripts/marka-logo.mjs --dosya logo.png "Marka Adı"   elde bulunan dosyayı aynı ölçüye getirir
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { logoKey } from '../lib/rows.js';

const UA = { 'user-agent': 'atalarmarine-logo/1.0 (info@atalarmakina.com)' };
const un = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").trim();
async function get(url, tries = 4) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30_000) });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      if (r.status === 404 || i >= tries - 1) return null;
    } catch (e) {
      if (i >= tries - 1) throw e;
    }
    await new Promise((ok) => setTimeout(ok, 1500 * (i + 1)));
  }
}
async function write(buf, name) {
  const art = await sharp(buf, { density: 300 }).flatten({ background: '#fff' }).trim({ background: '#fff', threshold: 18 }).resize(368, 140, { fit: 'inside' }).toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = art.info;
  const left = Math.floor((440 - w) / 2), top = Math.floor((200 - h) / 2);
  const out = `public/ana/marka/${logoKey(name)}.webp`;
  await sharp(art.data).extend({ left, right: 440 - w - left, top, bottom: 200 - h - top, background: '#fff' }).webp({ quality: 90 }).toFile(out);
  console.log('yazıldı', out);
}

const args = process.argv.slice(2);
if (args[0] === '--dosya') {
  if (!args[1] || !args[2]) throw new Error('Kullanım: --dosya <dosya> "<Marka Adı>"');
  await write(readFileSync(args[1]), args[2]);
} else {
  const page = String(await get('https://atalarmarine.com/markalar') || '');
  if (!/<h1[^>]*>Markalar/.test(page)) throw new Error('markalar sayfası okunamadı');
  const block = page.match(/<ul id="logosuz">(.*?)<\/ul>/s)?.[1] || '';
  const known = new Set(JSON.parse(readFileSync('data/marka-logosuz.json', 'utf8')).map(logoKey));
  const missing = [...block.matchAll(/<a [^>]*>(.*?)<\/a>/gs)].map((m) => un(m[1])).filter((n) => !known.has(logoKey(n)));
  console.log(missing.length ? `Logosu olmayan yeni marka: ${missing.join(', ')}` : 'Yeni marka yok.');
  if (missing.length && args[0] === '--indir') {
    const src = String(await get('https://marintek.store/tr/markalar/') || '');
    const logos = new Map([...src.matchAll(/<img[^>]*src="(\/media\/[^"]+)-\d+\.webp"[^>]*alt="([^"]*)"/g)].map((m) => [logoKey(un(m[2])), m[1]]));
    for (const n of missing) {
      const p = logos.get(logoKey(n));
      let buf = null;
      if (p) for (const w of ['-800', '-400', '-200']) if ((buf = await get(`https://marintek.store${p}${w}.webp`, 2))) break;
      if (buf) await write(buf, n);
      else console.log('marintek.store sayfasında logo yok:', n);
    }
  }
}
