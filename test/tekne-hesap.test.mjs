// Üyenin tekne kaydı (lib/saved-info.js). Yalnız TEST_DATABASE_URL tanımlıysa çalışır.
import test from 'node:test';
import assert from 'node:assert/strict';

const url = process.env.TEST_DATABASE_URL;
test('tekne hesapta şifreli, üyeye özel; geçersiz kayıt yazılmaz; üye silinince gider', { skip: !url }, async () => {
  process.env.DATABASE_URL = url;
  const { one, query } = await import('../lib/db.js');
  const { getBoat, saveBoat, deleteBoat } = await import('../lib/saved-info.js');
  const cols = (await one("SELECT string_agg(column_name, ',') AS c FROM information_schema.columns WHERE table_name = 'users' AND is_nullable = 'NO' AND column_default IS NULL")).c.split(',');
  const uye = async (k) => (await one(`INSERT INTO users (${cols.join(',')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(',')}) RETURNING id`, cols.map((c) => `tekne-test-${k}-${c}`))).id;
  await query("DELETE FROM users WHERE id IN (SELECT user_id FROM customer_boats)");
  const [a, b] = [await uye(`a${Date.now()}`), await uye(`b${Date.now()}`)];
  assert.ok((await saveBoat(a, { boy: '' })).error);
  assert.ok((await saveBoat(a, null)).error);
  assert.equal(await getBoat(a), null);
  await saveBoat(a, { ad: 'Gizli Ad', tip: 'salma', boy: '9,5', en: '3,1', motor: 'Yamaha', user_id: b });
  await saveBoat(a, { ad: 'Gizli Ad', tip: 'salma', boy: '9,6', en: '3,1', motor: 'Yamaha' });
  assert.deepEqual([(await getBoat(a)).boy, (await getBoat(a)).ad, await getBoat(b)], [9.6, 'Gizli Ad', null]);
  const enc = (await one('SELECT data_enc FROM customer_boats WHERE user_id = $1', [a])).data_enc;
  assert.ok(!enc.includes('Gizli'));
  await query('INSERT INTO customer_boats (user_id, data_enc) VALUES ($1, $2)', [b, enc]); // başka üyeye kopyalanan satır çözülmez
  assert.equal(await getBoat(b), null);
  await deleteBoat(b);
  assert.equal((await getBoat(a)).boy, 9.6);
  await query('DELETE FROM users WHERE id = ANY($1)', [[a, b]]);
  assert.equal((await one('SELECT count(*)::int AS n FROM customer_boats')).n, 0);
});
