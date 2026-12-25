import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { yazim } from '../lib/sync/yazim.js';
import { olculer } from '../lib/sync/olcu.js';
import { fotoDuzelt } from '../lib/sync/foto-duzelt.js';
import { variantName } from '../lib/sync/marintek.js';
import FOTO from '../data/foto-duzelt.json' with { type: 'json' };

test('yazım: yalnız kesin hatalar, büyük/küçük harf korunur', () => {
  assert.equal(yazim('Gööme acil durum merdiveni'), 'Gömme acil durum merdiveni');
  assert.equal(yazim('EGZOST HORTUMA MONTAJ'), 'EGZOZ HORTUMA MONTAJ');
  assert.equal(yazim('D halka,montaj gövdeli'), 'D halka, montaj gövdeli');
  assert.equal(yazim('Hortum Konnektöru\u0308'), 'Hortum Konnektörü');
  assert.equal(yazim('Pul, AIS304 paslanmaz'), 'Pul, AISI304 paslanmaz');
  assert.equal(yazim('Motafyon 11,5 mm, bardaklıklı'), 'Motafyon 11,5 mm, bardaklıklı');
});

test('ölçü: cümledeki değer tabloya girer, belirsiz olan girmez', () => {
  const o = (s, k) => Object.fromEntries(olculer([s], k));
  assert.deepEqual(o('Compact 12 seyir feneri. 12V/10W.'), { Voltaj: '12 V', Güç: '10 W' });
  assert.deepEqual(o('Puar. Ø 50 mm, boy 145 mm.'), { Boy: '145 mm', Ø: '50 mm' });
  assert.deepEqual(o('Menteşe, paslanmaz çelik. 67x48 mm'), { Ölçü: '67 x 48 mm' });
  assert.deepEqual(o('Kablo 12V ya da 24V sürümü.'), {});
  assert.deepEqual(o('Lamba. 12V/10W.', ['Volt', 'Watt']), {});
  // Kontrol ajanının bulduğu yanlış okumalar (2026-12-26)
  assert.deepEqual(o('Flatör. 12 veya 24V.'), {});
  assert.deepEqual(o('Panel. 8 ile 30V DC arası çalışır.'), {});
  assert.deepEqual(o('Silikon bant, 8000V yalıtım dayanımı.'), {});
  assert.deepEqual(o('10W-40 sentetik motor yağı.'), {});
  assert.deepEqual(o("Güç tüketimi 3 Watt'ın altındadır."), {});
  assert.deepEqual(o('Braket. 3,9x16 mm vida ile gelir.'), {});
  assert.deepEqual(o("Termik. 80V DC'ye kadar."), { 'Maksimum Voltaj': '80 V DC' });
  assert.deepEqual(Object.fromEntries(olculer(['Fener. 12V/10W.'], ['V'], { title: 'Çıpa feneri', values: ['24V'] })), { Güç: '10 W' });
  assert.deepEqual(o('Ø 35mm kürekler için uygundur.'), {});
});

test('fotoğraf düzeltmesi: yerine, çıkar, öne al; dosyalar var', () => {
  const a = '/img/aaaaaaaaaaaaaaaaaaaaaaaa.webp';
  const b = '/img/bbbbbbbbbbbbbbbbbbbbbbbb.webp';
  const d = { yerine: { X: ['/urun-foto/x.webp'] }, cikar: { Y: ['aaaaaaaaaaaaaaaaaaaaaaaa'], T: ['aaaaaaaaaaaaaaaaaaaaaaaa'] }, ilk: { Z: 'bbbbbbbbbbbbbbbbbbbbbbbb' } };
  assert.deepEqual(fotoDuzelt('X', [a], d), ['/urun-foto/x.webp']);
  assert.deepEqual(fotoDuzelt('Y', [a, b], d), [b]);
  assert.deepEqual(fotoDuzelt('T', [a], d), [a]);
  assert.deepEqual(fotoDuzelt('Z', [a, b], d), [b, a]);
  for (const f of Object.values(FOTO.yerine).flat()) if (f.startsWith('/urun-foto/')) assert.ok(existsSync(new URL(`../public${f}`, import.meta.url)), f);
});

test('X-Cape adı: birim iki kez yazılmaz', () => {
  const v = (n) => ({ sku: n, attrs: [['Boy', `${n} cm`]] });
  assert.equal(variantName({ title: 'X-Cape Şişme Kürek Sörfü', brand: 'X-Cape', variants: [v('290'), v('330')] }, v('290')), 'X-Cape Şişme Kürek Sörfü 290 cm');
});

test('zincir ürünlerine cümleden değer eklenmez; V çeşidinde genel voltaj yazmaz', async () => {
  const { marintekFacts } = await import('../lib/sync/marintek-metin.js');
  const v = { attrs: [['Renk', 'Siyah']] };
  const p = (title) => ({ title, desc: ['Maksimum voltaj 48 V. Su geçirmez yapıdadır.'], props: [], variants: [v] });
  assert.deepEqual([...marintekFacts(p('Quick zincir yıkama ayak butonu'), v).specs].map(([k]) => k), ['Renk']);
  const w = { attrs: [['V', '24 V']] };
  assert.ok(![...marintekFacts({ title: 'Fener', desc: [], props: [['Voltaj', '12 V']], variants: [w] }, w).specs].some(([k]) => /voltaj/i.test(k)));
});

test('yanlış anlamlı değer alınmaz: seri adı, tek led gücü, 12/55 W, kW çelişkisi, İngilizce binlik', () => {
  const o = (d, title = '') => Object.fromEntries(olculer([d], [], { title }));
  assert.equal(o('LightArmor 910V Serisi montaj tabanı.').Voltaj, undefined);
  assert.equal(o('Her biri 3W gücünde 7 ledli.')['Güç'], undefined);
  assert.equal(o('Halojen ampul 12/55W.')['Güç'], undefined);
  assert.equal(o('Çıkış 600 W.', 'CHIRP Transducer 1 kW')['Güç'], undefined);
  assert.equal(o('Kopma yükü 2,000 kg.')['Kırılma Yükü'], '2.000 kg');
  assert.equal(o("2 W'tan az enerji.")['Güç'], undefined);
  assert.equal(o('Max. 32V DC.')['Maksimum Voltaj'], '32 V DC');
});
