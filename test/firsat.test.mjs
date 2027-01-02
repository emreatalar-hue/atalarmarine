// Fiyat geçmişi ve "Fiyatı düşenler" (lib/firsat.js). Yalnız TEST_DATABASE_URL tanımlıysa çalışır.
import test from 'node:test';
import assert from 'node:assert/strict';

const url = process.env.TEST_DATABASE_URL;
test('fiyatı düşenler: 30 günlük geçmiş şartı, en düşük önceki fiyat, %5-%50 aralığı', { skip: !url }, async () => {
  process.env.DATABASE_URL = url;
  const { many, one, query } = await import('../lib/db.js');
  const { DUSEN_SQL, priceLogCleanup } = await import('../lib/firsat.js');
  const ekle = async (k, gecmis) => {
    const sku = `FRS-${k}`;
    await query('DELETE FROM products WHERE sku = $1', [sku]);
    const grup = (await one('SELECT slug FROM categories LIMIT 1')).slug;
    const { id } = await one("INSERT INTO products (sku, slug, source, name, group_slug, price, in_stock, thumb) VALUES ($1, lower($1), 'test', $1, $2, 10, true, '/x.webp') RETURNING id", [sku, grup]);
    assert.equal((await many('SELECT price FROM price_log WHERE product_id = $1', [id])).length, 1); // ekleme yazılır
    for (const [, p] of gecmis) await query('UPDATE products SET price = $2 WHERE id = $1', [id, p]);
    await query('UPDATE products SET price = price, in_stock = true WHERE id = $1', [id]); // değişmeyen fiyat satır eklemez
    assert.equal((await many('SELECT 1 FROM price_log WHERE product_id = $1', [id])).length, 1 + gecmis.length);
    await query('DELETE FROM price_log WHERE product_id = $1', [id]);
    for (const [gun, p] of gecmis) await query("INSERT INTO price_log (product_id, price, at) VALUES ($1, $2, now() - $3 * interval '1 day')", [id, p, gun]);
    return id;
  };
  await ekle('DUSTU', [[60, 100], [2, 80]]);
  await ekle('KISA', [[20, 100], [2, 80]]); // geçmiş 30 günü doldurmuyor
  await ekle('AZ', [[60, 100], [2, 97]]);
  await ekle('ONCEUCUZ', [[60, 80], [10, 100], [2, 79]]); // 30 gün içinde 80'e satılmış: %1 düşüş
  await ekle('HATA', [[60, 100], [2, 20]]);
  await ekle('ESKI', [[90, 100], [40, 80]]); // düşüş 30 günden eski
  const r = (await many(DUSEN_SQL)).filter((x) => x.sku.startsWith('FRS-'));
  assert.deepEqual(r.map((x) => [x.sku, x.onceki]), [['FRS-DUSTU', 100]]);
  // Panel fiyatı (yalnız admin_price yazılır) ve kaldırılması da geçmişe girer; eşitlemenin yazdığı örtülü fiyat girmez.
  const pn = await ekle('PANEL', [[60, 100]]);
  const log = async () => (await many('SELECT price::float8 AS p FROM price_log WHERE product_id = $1 ORDER BY at', [pn])).map((x) => x.p);
  await query('UPDATE products SET admin_price = 70 WHERE id = $1', [pn]);
  await query('UPDATE products SET price = 95 WHERE id = $1', [pn]);
  assert.deepEqual(await log(), [100, 70]);
  await query('UPDATE products SET admin_price = NULL WHERE id = $1', [pn]);
  await query('UPDATE products SET price = 90 WHERE id = $1', [pn]);
  assert.deepEqual(await log(), [100, 70, 95, 90]);
  assert.ok(!(await many(DUSEN_SQL)).some((x) => x.sku === 'FRS-PANEL')); // 70'e satılmıştı: 90 fırsat değildir
  const u = await ekle('SIL', [[300, 100], [200, 90], [100, 80]]);
  await priceLogCleanup();
  assert.deepEqual((await many('SELECT price::float8 AS p FROM price_log WHERE product_id = $1 ORDER BY at', [u])).map((x) => x.p), [80]);
  await query("DELETE FROM products WHERE sku LIKE 'FRS-%'");
});
