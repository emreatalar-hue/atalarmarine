// Kategori tanımları: gruplar, alt kategoriler ve kararlılık. Başlık kuralı örnekleri test/core.test.mjs'tedir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { subgroupFor, subgroupName, SUBGROUPS } from '../lib/sync/subgroups.js';
import groups from '../lib/sync/groups.js';

test('her alt kategori bilinen bir gruba bağlı; adı var, slug tekil ve adrese uygun', () => {
  const known = new Set(groups.map((g) => g.slug));
  assert.equal(known.size, groups.length, 'grup adresleri tekil');
  for (const [group, list] of Object.entries(SUBGROUPS)) {
    assert.ok(known.has(group), `bilinmeyen grup ${group}`);
    const seen = new Set();
    for (const s of list) {
      assert.match(s.slug, /^[a-z0-9-]+$/, `${group}/${s.slug}`);
      assert.ok(!seen.has(s.slug), `tekrarlanan slug ${group}/${s.slug}`);
      seen.add(s.slug);
      assert.equal(subgroupName(group, s.slug), s.name);
    }
  }
});

test('çok uzun başlık hızlı sınıflandırılır (300 karakter sınırı)', () => {
  const long = 'elektrikli batarya 512 '.repeat(2000) + ' !';
  const t0 = performance.now();
  for (const g of Object.keys(SUBGROUPS)) subgroupFor(g, long);
  assert.ok(performance.now() - t0 < 500, 'uzun başlık çok yavaş');
});
