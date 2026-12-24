// Kategori sayfası içerikleri (data/kategori/<grup>.json; biçim: tasarim/ICERIK-BICIMI.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import groups from '../lib/sync/groups.js';
import { SUBGROUPS } from '../lib/sync/subgroups.js';

const dir = new URL('../data/kategori/', import.meta.url);
const file = (slug) => new URL(`${slug}.json`, dir);
const load = (slug) => JSON.parse(readFileSync(file(slug), 'utf8'));
const text = (v, where) => assert.ok(typeof v === 'string' && v.trim(), `boş / metin değil: ${where}`);
const texts = (v, where) => {
  assert.ok(Array.isArray(v) && v.length, `boş liste: ${where}`);
  v.forEach((x, i) => text(x, `${where}[${i}]`));
};
const strings = (v) => (typeof v === 'string' ? [v] : Object.values(v ?? {}).flatMap(strings));

test('her grubun içerik dosyası var; fazladan dosya yok', () => {
  const missing = groups.filter((g) => !existsSync(file(g.slug))).map((g) => g.slug);
  assert.deepEqual(missing, []);
  const known = new Set(groups.map((g) => `${g.slug}.json`));
  assert.deepEqual(readdirSync(dir).filter((f) => f.endsWith('.json') && !known.has(f)), []);
});

test('biçim: başlık, meta, giriş, karşılaştırma tablosu, bloklar, sorular', () => {
  for (const { slug } of groups) {
    const c = load(slug);
    text(c.h1, `${slug}.h1`);
    text(c.title, `${slug}.title`);
    assert.ok(c.title.length <= 60, `${slug}.title ${c.title.length}`);
    assert.doesNotMatch(c.title, /Atalar Marine/, `${slug}.title: site adı yazılmaz`);
    text(c.description, `${slug}.description`);
    assert.ok(c.description.length <= 155, `${slug}.description ${c.description.length}`);
    texts(c.giris, `${slug}.giris`);
    assert.ok(c.karsilastirma?.length, `${slug}: karşılaştırma yok`);
    for (const t of c.karsilastirma) {
      text(t.baslik, `${slug}.karsilastirma.baslik`);
      assert.ok(t.sutunlar.length >= 3 && t.sutunlar.length <= 5, `${slug} «${t.baslik}» sütun ${t.sutunlar.length}`);
      assert.ok(t.satirlar.length >= 3 && t.satirlar.length <= 7, `${slug} «${t.baslik}» satır ${t.satirlar.length}`);
      for (const r of t.satirlar) assert.equal(r.length, t.sutunlar.length, `${slug} «${t.baslik}» hücre sayısı`);
    }
    for (const b of c.bloklar || []) {
      text(b.baslik, `${slug}.bloklar.baslik`);
      assert.ok((b.paragraflar?.length || 0) + (b.liste?.length || 0) > 0, `${slug} boş blok «${b.baslik}»`);
    }
    for (const q of c.sss || []) text(q.s, `${slug}.sss.s`), text(q.c, `${slug}.sss.c`);
  }
});

test('alt kategoriler eksiksiz: her alt slug için kısa metin ve giriş; tanımsız slug yok', () => {
  for (const { slug } of groups) {
    const altlar = load(slug).altlar || {};
    const want = (SUBGROUPS[slug] || []).map((s) => s.slug);
    assert.deepEqual(want.filter((s) => !altlar[s]), [], `${slug}: eksik alt metin`);
    assert.deepEqual(Object.keys(altlar).filter((s) => s !== 'diger' && !want.includes(s)), [], `${slug}: tanımsız alt slug`);
    for (const [k, v] of Object.entries(altlar)) {
      text(v.kisa, `${slug}/${k}.kisa`);
      assert.ok([].concat(v.giris).every((x) => typeof x === 'string' && x.trim()), `${slug}/${k}.giris`);
    }
  }
});

test('metinler düz yazı: uzun tire ve HTML yok, site kurallarına aykırı söz yok', () => {
  for (const { slug } of groups) {
    for (const s of strings(load(slug))) {
      assert.ok(!s.includes('—'), `${slug}: uzun tire: ${s.slice(0, 80)}`);
      assert.doesNotMatch(s, /<\/?[a-z][^>]*>/i, `${slug}: HTML: ${s.slice(0, 80)}`);
      assert.doesNotMatch(s, /peşin kaça|pesinkaca|zentra/i, slug);
    }
  }
});
