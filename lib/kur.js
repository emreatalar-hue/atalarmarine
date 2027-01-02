// Günün döviz kuru: TCMB efektif satış (USD, EUR). fx_rates tablosunda saklanır; panelden dövizle girilen fiyatlar bununla hesaplanır.
// Eşitleme her turda yeniler (lib/sync/run.js). TCMB okunamazsa son kur kullanılır; son bir haftada yazılmış kurdan %30'dan çok sapan kur yazılmaz.
import { many, query } from './db.js';
import { fetchTcmb } from './sync/marintek.js';
import { panelFiyat } from './panel-fiyat.js';

/** Saklanan kurlar: { USD, EUR, date } (hiç yoksa {}). */
export async function savedRates() {
  const rows = await many("SELECT cur, rate::float8 AS rate, rate_date, updated_at > now() - interval '7 days' AS yeni FROM fx_rates");
  return rows.length ? { ...Object.fromEntries(rows.map((r) => [r.cur, r.rate])), date: rows[0].rate_date, yeni: rows.every((r) => r.yeni) } : {};
}

/** TCMB'den okuyup saklar; dönüş: geçerli kurlar ve yazılmayan kurun uyarısı. */
export async function refreshRates({ fetchImpl = fetchTcmb } = {}) {
  const old = await savedRates();
  const now = await fetchImpl();
  const warn = [];
  if (!now) warn.push('TCMB kuru okunamadı; son kayıtlı kur kullanıldı');
  for (const cur of ['USD', 'EUR']) {
    const v = now?.[cur];
    if (!(v > 0)) continue;
    if (old[cur] && old.yeni && Math.abs(v / old[cur] - 1) > 0.3) {
      warn.push(`${cur} kuru ${old[cur]} → ${v} olağan dışı; yazılmadı`);
      continue;
    }
    await query(
      `INSERT INTO fx_rates (cur, rate, rate_date, updated_at) VALUES ($1, $2, $3, now())
       ON CONFLICT (cur) DO UPDATE SET rate = EXCLUDED.rate, rate_date = EXCLUDED.rate_date, updated_at = now()`,
      [cur, v, now.date]
    );
  }
  return { rates: await savedRates(), warn };
}

/** Panelden fiyat kaydedilirken: kayıtlı kur, hiç yoksa TCMB. */
export async function currentRates() {
  const r = await savedRates();
  return r.USD && r.EUR ? r : (await refreshRates()).rates;
}

/** Dövizle girilmiş panel fiyatlarının TL karşılığını günün kuruyla yeniler; değişen ürün sayısını döner. */
export async function applyPanelRates(rates) {
  const rows = await many("SELECT id, admin_amount::float8 AS amount, admin_cur AS cur, admin_vat AS vat, admin_price::float8 AS price FROM products WHERE admin_cur IN ('USD', 'EUR') AND admin_amount IS NOT NULL");
  let n = 0;
  for (const r of rows) {
    const v = panelFiyat(r, rates);
    if (!v || v === r.price) continue;
    n += (await query('UPDATE products SET admin_price = $2, updated_at = now() WHERE id = $1 AND admin_cur = $3 AND admin_amount = $4', [r.id, v, r.cur, r.amount])).rowCount;
  }
  return n;
}
