// Kargo satırının sözleşme belgelerinde görünümü (kural ve hesap testleri test/core.test.mjs'tedir).
import test from 'node:test';
import assert from 'node:assert/strict';

test('sözleşme metinleri: kargo satırı tutarı ve kuralı yazar, ücretsizse "Ücretsiz"', async () => {
  const { orderDocs } = await import('../lib/legal-docs.js');
  const seller = { title: 'Satıcı Ltd', address: 'İzmir', phone: '1', email: 'a@b.c' };
  const order = { customer: { name: 'A' }, lines: [{ name: 'Pompa', sku: 'P-1', price: 250, qty: 1, shippingFee: 300 }], subtotal: 250, discount: 0, shipping: 300, total: 550 };
  const d = orderDocs({ seller, payDays: 3, order });
  for (const html of [d.preInfo, d.contract]) assert.match(html, /Kargo \(1\.500 TL altındaki her ürün için 300 TL\)<\/td><td align="right">300 TL/);
  const free = orderDocs({ seller, payDays: 3, order: { ...order, lines: [{ ...order.lines[0], price: 1600, shippingFee: 0 }], subtotal: 1600, shipping: 0, total: 1600 } });
  assert.match(free.preInfo, /<td colspan="3" align="right">Kargo<\/td><td align="right">Ücretsiz/);
});
