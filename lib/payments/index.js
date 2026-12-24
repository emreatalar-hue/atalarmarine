// Kartlı ödeme: seçilen sanal POS (ODEME_SAGLAYICI = paytr | iyzico) ve ödeme denemelerinin kaydı.
// - Kart bilgisi sitemize girilmez: kart formu sağlayıcının sayfasındadır. Anahtarlar yalnız sunucu ortamında durur.
// - Tarayıcının "başarılı" dönüşüne güvenilmez: sipariş yalnız imzalı bildirim (PayTR) ya da sunucu sorgusu (iyzico) ile ödenmiş olur.
// - Aynı bildirim birden çok kez gelebilir; sonuç bir kez işlenir (settle).
import { randomBytes } from 'node:crypto';
import { one, many, query, tx } from '../db.js';
import { encrypt, encryptJson, decrypt, decryptJson, sha256 } from '../crypto.js';
import * as paytr from './paytr.js';
import * as iyzico from './iyzico.js';
import { kurus } from './util.js';

const TOKEN_CTX = 'payment_attempts.token';
const EVENT_CTX = 'payment_events.payload';
const LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/;
/** Deneme sağlayıcısı yalnız yerel geliştirme adresinde açılır; canlı alan adında hiçbir ayarla açılmaz. */
export const demoAllowed = (e = process.env) => e.ODEME_SAGLAYICI === 'deneme' && LOCAL.test(String(e.APP_URL || ''));
const demo = { configured: demoAllowed, start: async (ctx) => ({ type: 'redirect', url: `/odeme/deneme?r=${ctx.ref}` }) };
const ALL = { paytr, iyzico };

/** Kullanılabilir sağlayıcının adı ya da null (anahtarlar eksikse kart seçeneği gösterilmez). */
export function cardProvider(e = process.env) {
  const name = String(e.ODEME_SAGLAYICI || '').trim().toLowerCase();
  if (demoAllowed(e)) return 'deneme';
  return ALL[name]?.configured(e) ? name : null;
}
export const PROVIDER_LABEL = { paytr: 'PayTR', iyzico: 'iyzico', deneme: 'Deneme' };

/** Sipariş için yeni ödeme oturumu açar. Dönüş: { type: 'iframe' | 'redirect', url } ya da { error }. */
export async function startPayment(order, { ip, base }) {
  const name = cardProvider();
  if (!name) return { error: 'Kartla ödeme şu an kapalı. Lütfen bizimle iletişime geçin.' };
  // İncelemedeki ya da tamamlanmış ödeme varken ikinci ödeme açılmaz (çift çekim olmasın).
  if (await one("SELECT 1 AS x FROM payment_attempts WHERE order_id = $1 AND status IN ('inceleme', 'odendi') LIMIT 1", [order.id])) return { done: true, error: 'Bu siparişin ödemesi inceleniyor; yeniden ödeme yapmayın.' };
  const customer = decryptJson(order.customer_enc, `orders.customer:${order.id}`);
  const items = await many('SELECT i.sku, i.name, i.unit_price, i.quantity FROM order_items i WHERE i.order_id = $1 ORDER BY i.id', [order.id]);
  const lines = items.map((i) => ({ sku: i.sku, name: i.name, price: Number(i.unit_price), qty: Number(i.quantity) }));
  const ref = `${order.order_no.replace(/[^A-Z0-9]/gi, '')}X${randomBytes(10).toString('hex')}`;
  const a = await one('INSERT INTO payment_attempts (order_id, provider, ref, amount) VALUES ($1, $2, $3, $4) RETURNING id', [order.id, name, ref, order.total]);
  try {
    const mod = name === 'deneme' ? demo : ALL[name];
    const back = `${base}/odeme/donus?r=${ref}`;
    const r = await mod.start({ ref, orderNo: order.order_no, total: Number(order.total), shipping: Number(order.shipping || 0), customer, lines, ip, okUrl: back, failUrl: `${back}&s=0`, callbackUrl: `${base}/api/odeme/iyzico` });
    if (r.token) await query('UPDATE payment_attempts SET token_enc = $2, token_hash = $3 WHERE id = $1', [a.id, encrypt(r.token, `${TOKEN_CTX}:${a.id}`), sha256(r.token)]);
    return { type: r.type, url: r.url };
  } catch (err) {
    console.error('[ödeme]', order.order_no, err.message);
    await query("UPDATE payment_attempts SET status = 'basarisiz', error = $2, updated_at = now() WHERE id = $1", [a.id, String(err.message).slice(0, 300)]);
    return { error: 'Ödeme sayfası şu an açılamadı. Biraz sonra yeniden deneyin; siparişiniz kayıtlı.' };
  }
}

/**
 * Doğrulanmış sonucu bir kez işler. r: { ref, ok, review, paid, currency, providerId, error }.
 * Çekilen tutar sipariş toplamından azsa ya da para birimi TL değilse sipariş ödenmiş sayılmaz ('inceleme').
 */
export async function settle(provider, r, raw = {}) {
  return tx(async (c) => {
    const a = (await c.query('SELECT * FROM payment_attempts WHERE ref = $1 AND provider = $2 FOR UPDATE', [r.ref, provider])).rows[0];
    if (!a) return { unknown: true };
    const o = (await c.query('SELECT id, order_no, status, total FROM orders WHERE id = $1 FOR UPDATE', [a.order_id])).rows[0];
    if (a.status === 'odendi') return { orderNo: o.order_no, status: 'odendi', repeat: true };
    let status = r.ok ? 'odendi' : r.review ? 'inceleme' : 'basarisiz';
    let error = r.error || null;
    if (r.ok) {
      if (!['TL', 'TRY'].includes(String(r.currency || 'TL'))) {
        status = 'inceleme';
        error = `para birimi ${r.currency}`;
      } else if (kurus(r.paid) < kurus(o.total)) {
        status = 'inceleme';
        error = `çekilen tutar eksik (${r.paid} / ${o.total})`;
      }
    }
    await c.query('UPDATE payment_attempts SET status = $2, paid_amount = $3, provider_id = $4, error = $5, checked_at = now(), updated_at = now() WHERE id = $1', [a.id, status, r.paid || null, r.providerId || null, error]);
    const ev = (await c.query('INSERT INTO payment_events (order_id, provider, status, amount) VALUES ($1, $2, $3, $4) RETURNING id', [o.id, provider, status, r.paid || null])).rows[0];
    await c.query('UPDATE payment_events SET payload_enc = $2 WHERE id = $1', [ev.id, encryptJson(raw, `${EVENT_CTX}:${ev.id}`)]);
    if (status === 'odendi') {
      if (o.status === 'odeme-bekleniyor') {
        await c.query("UPDATE orders SET status = 'odeme-alindi', payment_status = 'odendi', paid_at = coalesce(paid_at, now()), provider_ref = $2, updated_at = now() WHERE id = $1", [o.id, r.providerId || a.ref]);
        // Kartlı siparişte sipariş onayı e-postası (sözleşme metinleriyle) ödeme alınınca kuyruğa girer.
        await c.query("INSERT INTO order_mails (order_id, kind) VALUES ($1, 'onay') ON CONFLICT DO NOTHING", [o.id]);
      } else {
        // İptal edilmiş ya da zaten ödenmiş siparişe ikinci ödeme: durum değişmez, yönetimde uyarı görünür (iade gerekir).
        await c.query("UPDATE orders SET payment_status = 'fazla-odeme', overpaid_mail_at = NULL, updated_at = now() WHERE id = $1", [o.id]);
      }
    }
    return { orderNo: o.order_no, status };
  });
}

/** iyzico dönüşü: belirteçle deneme bulunur, sonuç iyzico'dan sorgulanır. */
export async function settleIyzico(token) {
  if (typeof token !== 'string' || token.length < 10 || token.length > 200) return null;
  const a = await one("SELECT id, ref, order_id, status FROM payment_attempts WHERE token_hash = $1 AND provider = 'iyzico'", [sha256(token)]);
  if (!a) return null;
  if (a.status !== 'odendi') {
    const d = await iyzico.retrieve(token, a.ref);
    if (d.valid && d.ref === a.ref && !d.pending) await settle('iyzico', d, d);
    // Kesin ret yanıtı imzasız gelir: deneme başarısız görünür (müşteri yeniden deneyebilir); sipariş kapanmaz, sonradan imzalı başarı gelirse işlenir.
    else if (d.failed) await query("UPDATE payment_attempts SET status = 'basarisiz', checked_at = now(), error = $2, updated_at = now() WHERE id = $1 AND status IN ('basladi', 'basarisiz')", [a.id, d.error || 'reddedildi']);
    else await query('UPDATE payment_attempts SET checked_at = now(), error = coalesce(nullif($2, \'\'), error) WHERE id = $1', [a.id, d.error || '']);
  }
  return a.ref;
}

/** İşçi (dakikada bir): tarayıcısı kapanmış iyzico ödemelerini sorgular (ret yanıtı alanları da belirteç ömrü boyunca: aynı ekranda başka kartla ödenmiş olabilir); 24 saat ödenmeyen kartlı siparişleri kapatır. */
export async function processPayments(log = () => {}) {
  if (iyzico.configured()) {
    const rows = await many(
      `SELECT id, token_enc FROM payment_attempts WHERE provider = 'iyzico' AND (status IN ('basladi', 'inceleme') OR (status = 'basarisiz' AND created_at > now() - interval '150 minutes')) AND token_enc IS NOT NULL
         AND created_at BETWEEN now() - interval '3 days' AND now() - interval '3 minutes'
         AND (checked_at IS NULL OR checked_at < now() - interval '15 minutes') ORDER BY created_at LIMIT 10`
    );
    for (const r of rows) {
      try {
        await settleIyzico(decrypt(r.token_enc, `${TOKEN_CTX}:${r.id}`));
      } catch (err) {
        await query('UPDATE payment_attempts SET checked_at = now() WHERE id = $1', [r.id]);
        log(`HATA iyzico sorgusu: ${err.message}`);
      }
    }
  }
  const x = await query(
    `UPDATE orders o SET status = 'iptal', updated_at = now() WHERE payment_method = 'kart' AND status = 'odeme-bekleniyor' AND created_at < now() - interval '24 hours' AND updated_at < now() - interval '24 hours'
       AND NOT EXISTS (SELECT 1 FROM payment_attempts a WHERE a.order_id = o.id AND (a.status IN ('inceleme', 'odendi') OR a.created_at > now() - interval '3 hours'))`
  );
  if (x.rowCount) log(`Ödemesi tamamlanmayan ${x.rowCount} kartlı sipariş kapatıldı.`);
}

/** Siparişin son ödeme denemesi: { status, error, provider } ya da null. */
export const lastAttempt = (orderId) => one('SELECT status, error, provider, paid_amount, created_at FROM payment_attempts WHERE order_id = $1 ORDER BY CASE status WHEN \'odendi\' THEN 0 WHEN \'inceleme\' THEN 1 ELSE 2 END, created_at DESC LIMIT 1', [orderId]);

/** Dönüş adresi için: işlem numarası → sipariş numarası ve erişim anahtarı (yalnız son 3 saat içinde açılmış denemelerde). */
export async function orderForRef(ref) {
  if (!/^[A-Za-z0-9]{20,64}$/.test(String(ref || ''))) return null;
  const o = await one("SELECT o.id, o.order_no, o.access_key_enc FROM payment_attempts a JOIN orders o ON o.id = a.order_id WHERE a.ref = $1 AND a.created_at > now() - interval '3 hours'", [ref]);
  if (!o) return null;
  let key = '';
  try {
    key = decrypt(o.access_key_enc, `orders.access_key:${o.id}`);
  } catch {
    /* anahtar yoksa sipariş takip sayfası */
  }
  return { orderNo: o.order_no, key };
}
