import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import sharp from 'sharp';

test('markalar: logosu olan önce, Türkçe alfabetik, aynı marka bir kez', async () => {
  const { splitBrands } = await import('../lib/markalar.js');
  const r = splitBrands([{ name: 'Yamaha' }, { name: 'Çapa' }, { name: 'YAMAHA' }, { name: 'Attwood' }, { name: 'Blue Sea Systems' }, { name: ' ' }], ['yamaha', 'attwood', 'blue-sea-systems']);
  assert.deepEqual(r.withLogo.map((b) => b.key), ['attwood', 'blue-sea-systems', 'yamaha']);
  assert.deepEqual(r.textOnly.map((b) => b.name), ['Çapa']);
});

test('marka logoları: ölçü 440 x 200 ya da 220 x 100; logosuz listesindeki markanın dosyası yok', async () => {
  const { logoKey } = await import('../lib/rows.js');
  const dir = 'public/ana/marka/';
  const files = readdirSync(dir);
  for (const f of files) {
    const m = await sharp(dir + f).metadata();
    assert.ok(['440x200', '220x100'].includes(`${m.width}x${m.height}`), f);
  }
  for (const n of JSON.parse(readFileSync('data/marka-logosuz.json', 'utf8'))) assert.ok(!files.includes(`${logoKey(n)}.webp`), n);
});

test('markalar: aynı markanın iki yazımı tek satır', async () => {
  const { splitBrands } = await import('../lib/markalar.js');
  const r = splitBrands([{ name: 'Marine Town' }, { name: 'Marinetown' }, { name: 'Fireboy-Xintex' }], ['marinetown']);
  assert.deepEqual([...r.withLogo, ...r.textOnly].map((b) => b.name), ['Marinetown', 'Fireboy-Xintex']);
});
