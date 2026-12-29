// Kapak afişleri: stokta olmayan afiş kalkar; görüntülenme sayacı kişisel veri tutmaz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { visibleHero } from '../lib/home.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const url = process.env.TEST_DATABASE_URL;

test('stokta olmayan ya da kaldırılmış ürünün afişi gösterilmez; ürün bilgisi okunamazsa hepsi kalır', () => {
  const list = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
  const keys = (hero) => visibleHero(list, hero).map((h) => h.key).join('');
  assert.equal(keys({ a: { slug: 'a', price: 10 }, b: { slug: 'b', price: 0 }, c: null }), 'a');
  assert.equal(keys({ a: { slug: 'a', price: 10 }, b: { slug: 'b', price: 5 }, c: { slug: 'c', price: 1 } }), 'abc');
  assert.equal(keys({}), 'abc');
});

test('her kapak afişinin ürün kodu ve bütün görselleri var; ürün kodu olan her afiş sayfada', () => {
  const page = read('app/page.js');
  const heroKeys = [...page.slice(page.indexOf('const HERO = ['), page.indexOf('/** public/ana')).matchAll(/\{ key: '([a-z0-9]+)'/g)].map((m) => m[1]);
  const home = read('lib/home.js');
  const skuKeys = [...home.slice(home.indexOf('const HERO_SKUS'), home.indexOf('/** Kapak afişlerindeki')).matchAll(/^ {2}([a-z0-9]+): \[/gm)].map((m) => m[1]);
  assert.ok(heroKeys.length >= 10);
  assert.deepEqual([...heroKeys].sort(), [...skuKeys].sort());
  for (const k of heroKeys) for (const on of ['', '-on']) for (const w of [960, 1920, 2880]) assert.ok(existsSync(new URL(`../public/ana/afis-${k}${on}-${w}.webp`, import.meta.url)), `afis-${k}${on}-${w}.webp`);
});

test('sayaç: yalnız ürün + gün toplamı; IP ve ziyaretçi bilgisi yazılmaz, sayı dışarı verilmez', () => {
  const t = /CREATE TABLE IF NOT EXISTS product_views \(([\s\S]*?)\n\);/.exec(read('db/schema.sql'))[1];
  assert.deepEqual([...t.matchAll(/^ {2}([a-z_]+) /gm)].map((m) => m[1]), ['product_id', 'day', 'views']);
  assert.doesNotMatch(read('components/ViewCount.js'), /localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(read('app/api/kapak/route.js'), /views|total/);
});

test('sayaç veritabanı: sayılır, gizli ürün sayılmaz, çeşitler tek satır, stokta olmayan aday olmaz', { skip: !url && 'TEST_DATABASE_URL yok' }, async () => {
  process.env.DATABASE_URL = url;
  const { query, one, pool } = await import('../lib/db.js');
  const { countView, topViewed } = await import('../lib/sayac.js');
  const g = (await one('SELECT slug FROM categories LIMIT 1')).slug;
  const add = (s, stock, pending = false) => query("INSERT INTO products (sku, slug, source, name, group_slug, price, in_stock, pending) VALUES ($1, lower($1), 'kadmec', $1, $2, 100, $3, $4)", [s, g, stock, pending]);
  try {
    await add('SAYAC-1', true); await add('SAYAC-2', false); await add('SAYAC-3', true, true);
    for (let i = 0; i < 3; i++) assert.equal(await countView('sayac-1'), true);
    assert.equal(await countView('sayac-2'), true);
    assert.equal(await countView('sayac-3'), false);
    assert.equal(await countView("x' OR 1=1"), false);
    assert.equal((await one("SELECT views FROM product_views v JOIN products p ON p.id = v.product_id WHERE p.sku = 'SAYAC-1'")).views, 3);
    const top = (await topViewed(100)).items.map((p) => p.sku);
    assert.ok(top.includes('SAYAC-1'));
    assert.ok(!top.includes('SAYAC-2') && !top.includes('SAYAC-3'));
  } finally {
    await query("DELETE FROM products WHERE sku LIKE 'SAYAC-%'");
    await pool().end();
  }
});
