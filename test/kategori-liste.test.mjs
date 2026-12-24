// Kategori listesi: özellik süzgeçleri, liste satırı özellikleri ve simgeler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildFacets, facetCounts, facetIds, pickedFacets, listSpecs, mergeFamily } from '../lib/spec-badges.js';
import { parseCatFilters, isFiltered, pageHref } from '../lib/rows.js';
import { ICONS, specIconFor } from '../lib/spec-icons.js';

const rows = [
  ['1', '4 Hp', 'Kısa (S)'], ['2', '6 Hp', 'Uzun (L)'], ['3', '9,9 Hp', 'Kısa (S) / Uzun (L)'], ['4', '6 kW', 'Uzun (20″)'], ['5', '20 Hp', 'Ekstra uzun (X)'], ['6', '20 Hp', 'Uzun (L)'],
].map(([id, g, s]) => ({ id, family: `f${id}`, attrs: { Marka: ['Honda'], Güç: [g], 'Şaft boyu': [s], 'Model kodu': [`M${id}`] } }));

test('özellik süzgeci: değerler aralığa ve sınıfa toplanır; marka ve model süzgeç olmaz', () => {
  const f = buildFacets(rows);
  assert.deepEqual(f.map((x) => x.key).sort(), ['guc', 'saft-boyu']);
  const guc = facetCounts(f, rows).find((x) => x.key === 'guc');
  assert.deepEqual(guc.options.map((o) => [o.id, o.n]), [['5-hp-ve-alti', 1], ['5-10-hp', 3], ['10-30-hp', 2]], '6 kW = 8 hp');
  const saft = facetCounts(f, rows).find((x) => x.key === 'saft-boyu');
  assert.deepEqual(saft.options.map((o) => [o.label, o.n]), [['Kısa (S)', 2], ['Uzun (L)', 4], ['Ekstra uzun (X)', 1]]);
});

test('özellik süzgeci: süzgeçler arasında VE, seçenekler arasında VEYA; tanımsız seçim yok sayılır', () => {
  const f = buildFacets(rows);
  const p = pickedFacets(f, ['guc:5-10-hp', 'saft-boyu:kisa-s', 'yok:x', 'guc:yok']);
  assert.deepEqual(facetIds(f, p), ['3']);
  assert.deepEqual(facetIds(f, pickedFacets(f, ['guc:5-10-hp', 'guc:10-30-hp'])).sort(), ['2', '3', '4', '5', '6']);
  assert.equal(facetIds(f, pickedFacets(f, ['yok:x'])), null);
  // Kendi süzgecinin sayıları kendi seçiminden etkilenmez.
  assert.deepEqual(facetCounts(f, rows, p).find((x) => x.key === 'guc').options.map((o) => [o.id, o.n, o.on]), [['5-hp-ve-alti', 1, false], ['5-10-hp', 1, true]]);
});

test('özellik ve görünüm adreste: doğrulanır, taşınır, dizine alınmaz', () => {
  const f = parseCatFilters({ ozellik: ['guc:5-10-hp', "x'; DROP", 'guc:5-10-hp'], gorunum: 'izgara' });
  assert.deepEqual(f.ozellik, ['guc:5-10-hp']);
  assert.equal(pageHref('/kategori/a', 2, f), '/kategori/a?ozellik=guc%3A5-10-hp&gorunum=izgara&sayfa=2');
  assert.ok(isFiltered(f));
  assert.equal(parseCatFilters({ gorunum: 'baska' }).gorunum, undefined);
});

test('liste satırı: çeşitlerin değerleri birleşir, tek çeşidin değeri hepsininmiş gibi yazılmaz', () => {
  const m = mergeFamily([{ Volt: ['12 V'], Boy: ['10 mm'], Renk: ['Mavi'] }, { Volt: ['24 V'], Boy: ['40 mm'], Renk: ['Mavi'] }, { Volt: ['12 V'], Boy: ['20 mm'], Renk: ['Mavi'], Ek: ['x'] }]);
  assert.deepEqual(m, { Volt: '12 V / 24 V', Boy: '10 – 40 mm', Renk: 'Mavi' });
  assert.ok(listSpecs({ Marka: ['X'], Güç: ['5 Hp'] }).every(([k]) => k !== 'Marka'));
});

test('simge: her özellik adı tanımlı bir simgeye gider', () => {
  for (const k of ['Güç', 'Batarya ağırlığı', 'Şaft boyu', 'Bilinmeyen', '', null, '__proto__']) assert.ok(Object.hasOwn(ICONS, specIconFor(k)), String(k));
  assert.equal(specIconFor('Batarya ağırlığı'), 'agirlik');
});

test('görünüm: kategori.css içinde 14 px altında yazı yok', () => {
  assert.doesNotMatch(readFileSync(new URL('../app/kategori.css', import.meta.url), 'utf8'), /font(?:-size)?:[^;}]*?\b(?:[1-9]|1[0-3])(?:\.\d+)?px\/|font-size:\s*(?:1[0-3]|[1-9])(?:\.\d+)?px/);
});
