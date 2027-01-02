import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { TAKIMLAR, kisayollar, takimSirasi } from '../lib/kisayol.js';

const gun = (n) => new Date(Date.parse('2027-01-02T09:00:00+03:00') + n * 86_400_000);
const adlar = (l) => l.map((x) => x[1]);

test('kısayollar: 30 günde bir tam değişir, iki sabit yerinde kalır, yedi takım sonra başa döner', () => {
  assert.deepEqual([0, 29, 30, 59, 60, 209, 210].map((n) => takimSirasi(gun(n))), [0, 0, 1, 1, 2, 6, 0]);
  // Değişim İstanbul gece yarısında olur.
  assert.deepEqual([takimSirasi(new Date('2027-01-31T20:59:00Z')), takimSirasi(new Date('2027-01-31T21:01:00Z'))], [0, 1]);
  for (let d = 0; d < TAKIMLAR.length; d++) {
    const a = adlar(kisayollar(() => true, gun(d * 30)));
    const b = adlar(kisayollar(() => true, gun(d * 30 + 30)));
    assert.equal(new Set(a).size, 6);
    assert.deepEqual([a[1], a[5]], ['Elektrikli motor', 'Su altı scooterı']);
    assert.deepEqual(a.filter((x) => b.includes(x)), ['Elektrikli motor', 'Su altı scooterı']);
  }
});

test('kısayollar: bütün görseller var, kategori tekrar etmez, ürünü kalmayan kategorinin yeri dolar', () => {
  const hepsi = TAKIMLAR.flat();
  assert.equal(new Set(hepsi.map((x) => x[2])).size, hepsi.length);
  for (const [img] of [...hepsi, ['tur-elektrikli'], ['tur-scooter']]) assert.ok(existsSync(new URL(`../public/ana/${img}-320.webp`, import.meta.url)), img);
  const l = kisayollar((s) => s !== 'tekne-elektronik', gun(0));
  assert.equal(l.length, 6);
  assert.ok(!adlar(l).includes('Elektronik'));
  assert.ok(!TAKIMLAR[1].some((x) => adlar(l).includes(x[1])), 'yedek bir sonraki takımdan gelmez');
  assert.deepEqual(kisayollar(() => false, gun(0)), []);
});
