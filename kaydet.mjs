// Kullanım: node kaydet.mjs <fetchBati çıktısı.json>
// Önceki günün kaydıyla karşılaştırır, sonra bugünün (İstanbul) kaydını yazar. Aynı gün yeniden çalışırsa yine önceki güne bakar.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const dir = new URL('./bati/', import.meta.url);
const { items } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (!Array.isArray(items) || !items.length) throw new Error('Liste boş, kayıt yazılmadı');

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
const now = Object.fromEntries(items.map((x) => [x.sku, [x.price, x.inStock]]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));

const zero = items.filter((x) => !(x.price > 0)).map((x) => x.sku);
console.log(`Fiyatı 0 olan: ${zero.join(', ') || 'yok'}`);

const last = readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f) && f.slice(0, 10) < today).sort().pop();
if (!last) console.log('Önceki kayıt yok, karşılaştırma yapılmadı.');
else {
  const old = JSON.parse(readFileSync(new URL(last, dir), 'utf8'));
  const both = Object.keys(now).filter((k) => old[k]);
  const line = (k) => `${k}: ${old[k][0]} → ${now[k][0]} TL`;
  const show = (title, list) => console.log(`${title}: ${list.length}${list.length ? `\n  ${list.join('\n  ')}` : ''}`);
  const valid = both.filter((k) => old[k][0] > 0 && now[k][0] > 0);
  console.log(`Karşılaştırılan kayıt: ${last.slice(0, 10)}, ortak ürün: ${both.length}`);
  show('OLAĞAN DIŞI (yarısı ya da altı, iki katı ya da üstü)', valid.filter((k) => now[k][0] <= old[k][0] / 2 || now[k][0] >= old[k][0] * 2).map(line));
  show('Fiyatı değişen', both.filter((k) => now[k][0] !== old[k][0]).map(line));
  show('Stoğu değişen', both.filter((k) => now[k][1] !== old[k][1]).map((k) => `${k}: ${now[k][1] ? 'stoğa girdi' : 'stoktan çıktı'}`));
  show('Listeden kalkan', Object.keys(old).filter((k) => !now[k]));
  show('Yeni gelen', Object.keys(now).filter((k) => !old[k]));
}
writeFileSync(new URL(`${today}.json`, dir), `{\n${Object.entries(now).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
console.log(`Yazıldı: bati/${today}.json (${items.length} ürün)`);
