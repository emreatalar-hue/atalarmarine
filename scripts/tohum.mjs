// Başlangıç kataloğu: boş veritabanında ilk Marintek taraması bitene kadar (~2 saat) mağaza boş kalmasın diye son taramanın verisi
// data/tohum/marintek.ndjson.gz'den yüklenir. Yalnız hiç geçerli tarama yoksa çalışır; ilk 15.30 taraması verinin yerine geçer.
// Dışa aktarma: node scripts/tohum.mjs --yaz
import { createReadStream, createWriteStream, existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createGunzip, createGzip } from 'node:zlib';
import { once } from 'node:events';
import { pool, one, query } from '../lib/db.js';

const FILE = new URL('../data/tohum/marintek.ndjson.gz', import.meta.url);

export async function seedCatalog(log = console.log) {
  if (!existsSync(FILE) || (await one("SELECT 1 AS x FROM marintek_scans WHERE status = 'done' LIMIT 1"))) return 0;
  const lines = createInterface({ input: createReadStream(FILE).pipe(createGunzip()), crlfDelay: Infinity });
  let head = null;
  let batch = [];
  let n = 0;
  let scan = null;
  const flush = async () => {
    if (!batch.length) return;
    await query(
      `INSERT INTO marintek_pages (slug, scan_id, status, data, fetched_at) SELECT x->>'slug', $2, 'ok', x, $3 FROM jsonb_array_elements($1::jsonb) x
       ON CONFLICT (slug) DO UPDATE SET scan_id = EXCLUDED.scan_id, status = 'ok', data = EXCLUDED.data, fetched_at = EXCLUDED.fetched_at`,
      [JSON.stringify(batch), scan.id, head.at]
    );
    n += batch.length;
    batch = [];
  };
  for await (const l of lines) {
    if (!l) continue;
    const j = JSON.parse(l);
    if (!head) {
      head = j;
      // Bitene kadar 'invalid': yükleme yarıda kalırsa eşitleme yarım kataloğu kullanmaz, sonraki açılış yeniden yükler.
      scan = await one("INSERT INTO marintek_scans (started_at, status, note) VALUES ($1, 'invalid', 'başlangıç kataloğu yükleniyor') RETURNING id", [head.at]);
      continue;
    }
    batch.push(j);
    if (batch.length >= 100) await flush();
  }
  await flush();
  await query("UPDATE marintek_scans SET status = 'done', finished_at = $2, total = $3, ok = $3, variants = $4, note = 'başlangıç kataloğu' WHERE id = $1", [scan.id, head.at, n, head.variants]);
  log(`Başlangıç kataloğu yüklendi: ${n} sayfa (${head.at}).`);
  return n;
}

if (process.argv.includes('--yaz')) {
  const s = await one("SELECT id, finished_at, variants FROM marintek_scans WHERE status = 'done' ORDER BY id DESC LIMIT 1");
  const gz = createGzip({ level: 9 });
  const out = createWriteStream(FILE);
  gz.pipe(out);
  gz.write(`${JSON.stringify({ at: s.finished_at, variants: Number(s.variants) })}\n`);
  for (let last = ''; ; ) {
    const { rows } = await query("SELECT slug, data FROM marintek_pages WHERE scan_id = $1 AND status = 'ok' AND slug > $2 ORDER BY slug LIMIT 300", [s.id, last]);
    if (!rows.length) break;
    for (const r of rows) gz.write(`${JSON.stringify({ ...r.data, slug: r.slug })}\n`);
    last = rows[rows.length - 1].slug;
  }
  gz.end();
  await once(out, 'finish');
  await pool().end();
}
