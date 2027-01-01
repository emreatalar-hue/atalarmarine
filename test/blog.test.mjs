import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { allPosts, anchor, inline, livePosts, plain } from '../lib/blog.js';
import groups from '../lib/sync/groups.js';

test('blog: bağlantı yalnız site içi yol ya da https', () => {
  assert.deepEqual(inline('Bir [bot](/kategori/sisme-bot) seçin.'), [{ x: 'Bir ' }, { x: 'bot', href: '/kategori/sisme-bot' }, { x: ' seçin.' }]);
  for (const bad of ['javascript:alert(1)', '//kotu.com', 'http://x.com', 'data:x']) assert.equal(inline(`[a](${bad})`)[0].href, undefined);
  assert.equal(anchor('Şaft boyu nasıl ölçülür?'), 'saft-boyu-nasil-olculur');
});

test('blog: gelecek tarihli yazı görünmez', () => {
  const all = allPosts();
  if (!all.length) return;
  const first = Math.min(...all.map((p) => Date.parse(p.tarih)));
  assert.equal(livePosts(first - 1).length, 0);
  assert.equal(livePosts(first).length >= 1, true);
});

test('blog: her dosya biçime uyar', () => {
  const dir = new URL('../data/blog/', import.meta.url);
  let files = [];
  try { files = readdirSync(dir).filter((f) => f.endsWith('.json')); } catch { return; }
  const posts = files.map((f) => ({ f, ...JSON.parse(readFileSync(new URL(f, dir), 'utf8')) }));
  assert.equal(allPosts().length, posts.length, 'okunamayan yazı var');
  const known = new Set(groups.map((g) => g.slug));
  const titles = new Set();
  const days = {};
  for (const p of posts) {
    assert.equal(p.f, `${p.slug}.json`);
    assert.ok(p.baslik.length <= 65, `${p.slug} başlık ${p.baslik.length}`);
    assert.ok(p.aciklama.length >= 110 && p.aciklama.length <= 160, `${p.slug} açıklama ${p.aciklama.length}`);
    assert.ok(known.has(p.kategori), `${p.slug} kategori ${p.kategori}`);
    assert.ok(!titles.has(p.baslik), `yinelenen başlık ${p.baslik}`);
    titles.add(p.baslik);
    assert.match(p.tarih, /^\d{4}-\d\d-\d\dT\d\d:\d\d:00\+03:00$/);
    const raw = JSON.stringify(p);
    assert.doesNotMatch(raw, /—|pesinkaca|peşinkaça|zentra/i, p.slug);
    assert.doesNotMatch(raw, /\d ?(?:TL|₺)\b/, `${p.slug}: fiyat yazılmaz`);
    const links = [...raw.matchAll(/\]\((\/[^)]+)\)/g)].map((m) => m[1]);
    assert.ok(links.length >= 4, `${p.slug}: iç bağlantı ${links.length}`);
    for (const l of links) assert.match(l, /^\/(kategori\/[a-z0-9-]+(\/[a-z0-9-]+)?|urun\/[a-z0-9-]+|blog(\/[a-z0-9-]+)?|iletisim|teklif)$/, `${p.slug}: ${l}`);
    for (const b of p.govde) assert.ok(['p', 'h2', 'h3', 'ul', 'ol', 'tablo', 'urunler'].includes(b.t), `${p.slug}: ${b.t}`);
    const words = plain(p.govde.flatMap((b) => (Array.isArray(b.x) ? b.x : b.satirlar ? b.satirlar.flat() : [b.x || ''])).join(' ')).split(/\s+/).length;
    assert.ok(words >= 600, `${p.slug}: ${words} sözcük`);
    // Kısa cevap ve kaynak 6 Ocak 2027'den sonraki yazılarda zorunludur (tasarim/BLOG-BICIMI.md); varsa her yazıda biçimi denetlenir.
    if (p.tarih >= '2027-01-06') assert.ok(p.kisaCevap && p.kaynaklar?.length, `${p.slug}: kisaCevap ve kaynaklar gerekli`);
    if (p.kisaCevap) {
      const n = p.kisaCevap.trim().split(/\s+/).length;
      assert.ok(n >= 40 && n <= 60, `${p.slug}: kısa cevap ${n} sözcük`);
      assert.doesNotMatch(p.kisaCevap, /[[\]<>]|https?:/, `${p.slug}: kısa cevap düz metindir`);
    }
    for (const k of p.kaynaklar || []) assert.ok(k.ad && /^https:\/\//.test(k.url), `${p.slug}: kaynak ${k.url}`);
    if (p.guncelleme) assert.ok(Date.parse(p.guncelleme) >= Date.parse(p.tarih), `${p.slug}: güncelleme yayından önce`);
    if (p.seoTitle) assert.ok(p.seoTitle.length <= 65, `${p.slug}: seoTitle ${p.seoTitle.length}`);
    (days[p.tarih.slice(0, 10)] ||= []).push(p.kategori);
  }
  for (const [d, c] of Object.entries(days)) assert.equal(new Set(c).size, c.length, `${d}: aynı kategori iki kez`);
});
