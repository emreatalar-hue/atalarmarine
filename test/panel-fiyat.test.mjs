// Panelden fiyat (TL / USD / EUR) ve stok adedi: saf hesap + gerçek PostgreSQL (TEST_DATABASE_URL yoksa o bölüm atlanır).
import test from 'node:test';
import assert from 'node:assert/strict';
import { panelFiyat, stokSecimi } from '../lib/panel-fiyat.js';
import { maxQtyOf } from '../lib/unit.js';

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

test('panel fiyatı: TL olduğu gibi, döviz kurla çevrilip yukarı yuvarlanır, KDV isteğe bağlı eklenir', () => {
  const r = { USD: 50, EUR: 60 };
  assert.equal(panelFiyat({ amount: 12500.9 }), 12500.9);
  assert.equal(panelFiyat({ amount: 1000, vat: true }), 1200);
  assert.equal(panelFiyat({ amount: 1000, cur: 'USD' }, r), 50995);
  assert.equal(panelFiyat({ amount: 100, cur: 'EUR', vat: true }, r), 7295);
  assert.equal(panelFiyat({ amount: 100, cur: 'USD' }, {}), null);
  assert.equal(panelFiyat({ amount: 0 }), null);
  assert.equal(panelFiyat({ amount: 5, cur: 'GBP' }, { GBP: 60 }), null);
});

test('stok seçimi ve sepet sınırı: adet girilmişse adet belirler', () => {
  assert.deepEqual([stokSecimi({ admin_qty: 0 }), stokSecimi({ admin_qty: null, admin_stock: false }), stokSecimi({})], ['adet', 'false', '']);
  assert.deepEqual([maxQtyOf({}, 3), maxQtyOf({}, 50), maxQtyOf({ maxQty: 200 }, 50), maxQtyOf({}, null), maxQtyOf({}, 0)], [3, 10, 50, 10, 10]);
});

test('veritabanı: kur yenilemesi, adet düşmesi, iptalde geri gelmesi', { skip: !url && 'TEST_DATABASE_URL yok' }, async () => {
  const { query, one, pool } = await import('../lib/db.js');
  const { refreshRates, applyPanelRates, savedRates } = await import('../lib/kur.js');
  const { updateProductAdmin } = await import('../lib/admin-data.js');
  const S = await import('../lib/shop.js');
  const g = (await one('SELECT slug FROM categories LIMIT 1')).slug;
  const wipe = async () => {
    await query("DELETE FROM orders WHERE id IN (SELECT order_id FROM order_items WHERE sku LIKE 'PANELT%')");
    await query("DELETE FROM products WHERE sku LIKE 'PANELT%'");
    await query('DELETE FROM fx_rates');
  };
  await wipe();
  try {
    await query("INSERT INTO products (sku, slug, source, name, group_slug, price, in_stock, pending) VALUES ('PANELT1', 'panelt1', 'bati', 'Panel deneme', $1, 2000, false, false)", [g]);
    const p = () => one("SELECT id, price::float AS price, in_stock, admin_qty FROM products WHERE sku = 'PANELT1'");
    const { id } = await p();
    await refreshRates({ fetchImpl: async () => ({ USD: 50, EUR: 60, date: '01.01.2027' }) });
    const base = { amount: 40, cur: 'USD', vat: false, price: panelFiyat({ amount: 40, cur: 'USD' }, await savedRates()), stock: null, hidden: false };
    await updateProductAdmin(id, { ...base, qty: 3, qtyPrev: null });
    assert.deepEqual(await p(), { id, price: 2095, in_stock: true, admin_qty: 3 });
    // Kur değişir: TL fiyat yenilenir; eşitlemenin kaynak fiyatı ve stoğu paneli ezmez.
    await applyPanelRates((await refreshRates({ fetchImpl: async () => ({ USD: 55, EUR: 60, date: '02.01.2027' }) })).rates);
    await query("UPDATE products SET price = 1500, in_stock = false WHERE sku = 'PANELT1'");
    assert.deepEqual(await p(), { id, price: 2295, in_stock: true, admin_qty: 3 });
    // Olağan dışı kur yazılmaz; TCMB okunamazsa son kur kalır.
    assert.equal((await refreshRates({ fetchImpl: async () => ({ USD: 5.5, EUR: 60 }) })).rates.USD, 55);
    assert.equal((await refreshRates({ fetchImpl: async () => null })).rates.USD, 55);

    // Sipariş: sepet en çok stok adedi kadar; adet düşer, biter, iptalde geri gelir.
    const q = await S.quote([{ sku: 'PANELT1', qty: 9 }]);
    assert.deepEqual([q.lines[0].qty, q.lines[0].max], [3, 3]);
    const customer = { name: 'Deneme Kişi', email: 'deneme@example.com', phone: '05320000000', address: 'Deneme', city: 'İzmir', district: 'Bornova' };
    const order = async (qty) => {
      const l = await S.legalPreview({ items: [{ sku: 'PANELT1', qty }], customer });
      return S.createOrder({ items: [{ sku: 'PANELT1', qty }], customer, expectedTotal: l.total, legalHash: S.orderLegalDocs({ customer, lines: (await S.quote([{ sku: 'PANELT1', qty }])).lines, subtotal: l.total, discount: 0, coupon: null, shipping: 0, total: l.total, method: 'havale' }).hash });
    };
    const o1 = await order(2);
    assert.ok(o1.orderNo, JSON.stringify(o1));
    assert.equal((await p()).admin_qty, 1);
    // Form açıkken düşen adet geri yazılmaz (qty = qtyPrev).
    await updateProductAdmin(id, { ...base, qty: 3, qtyPrev: 3 });
    assert.equal((await p()).admin_qty, 1);
    const o2 = await order(1);
    assert.ok(o2.orderNo);
    assert.deepEqual([(await p()).admin_qty, (await p()).in_stock], [0, false]);
    assert.ok((await S.createOrder({ items: [{ sku: 'PANELT1', qty: 1 }], customer, expectedTotal: 2295 })).error);
    await query("UPDATE orders SET status = 'iptal' WHERE order_no = $1", [o1.orderNo]);
    assert.deepEqual([(await p()).admin_qty, (await p()).in_stock], [2, true]);
    await query("UPDATE orders SET status = 'odeme-bekleniyor' WHERE order_no = $1", [o1.orderNo]);
    assert.equal((await p()).admin_qty, 0);
    // Stok yetmeden yeniden açılan sipariş iptal edilince olmayan adet üretilmez.
    await query("UPDATE orders SET status = 'iptal' WHERE order_no = $1", [o1.orderNo]);
    await updateProductAdmin(id, { ...base, qty: 1, qtyPrev: 2 });
    await query("UPDATE orders SET status = 'odeme-bekleniyor' WHERE order_no = $1", [o1.orderNo]);
    assert.equal((await p()).admin_qty, 0);
    await query("UPDATE orders SET status = 'iptal' WHERE order_no = $1", [o1.orderNo]);
    assert.equal((await p()).admin_qty, 1);
    await updateProductAdmin(id, { ...base, qty: 0, qtyPrev: 1 });
    // Panel kararı kaldırılınca kaynağa döner.
    await updateProductAdmin(id, { ...base, amount: null, price: null, qty: null, qtyPrev: 0 });
    assert.deepEqual(await p(), { id, price: 1500, in_stock: false, admin_qty: null });
  } finally {
    await wipe();
    await pool().end();
  }
});
