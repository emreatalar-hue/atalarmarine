// Şifreleme anahtarları: ortamda DATA_KEYS / INDEX_KEY yoksa kalıcı birimdeki (Volume, /app/storage) dosyadan okunur.
// Dosya da yoksa ilk kurulumda bir kez üretilir. Anahtar ekrana ya da günlüğe yazılmaz. Dosya kaybolursa müşteri verisi açılamaz: yedekleyin.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const DIR = process.env.KEY_DIR || '/app/storage';
export const KEY_FILE = join(DIR, 'anahtar.json');

/** Dosyadaki anahtarları ortama koyar. Dönüş: anahtarlar hazır mı. */
export function loadKeys() {
  if (process.env.DATA_KEYS && process.env.INDEX_KEY) return true;
  if (!existsSync(KEY_FILE)) return false;
  if (process.env.DATA_KEYS || process.env.INDEX_KEY) throw new Error('DATA_KEYS ve INDEX_KEY birlikte tanımlanmalı ya da ikisi de boş bırakılmalı.');
  const k = JSON.parse(readFileSync(KEY_FILE, 'utf8'));
  process.env.DATA_KEYS = k.DATA_KEYS;
  process.env.INDEX_KEY = k.INDEX_KEY;
  return true;
}

// Şifreli müşteri verisi tutan tablolar (db/schema.sql "_enc" sütunları). Site ayarı gibi veri içermeyen tablolar yoktur.
const NONEMPTY = ['users', 'orders', 'quote_requests', 'customer_addresses', 'customer_invoices', 'customer_boats', 'order_receipts', 'payment_events', 'asistan_messages', 'asistan_support'];
const NOTNULL = { admins: ['totp_secret_enc', 'totp_pending_enc'], product_questions: ['email_enc'], product_alerts: ['email_enc'], cart_reminders: ['email_enc'], asistan_conversations: ['first_enc'] };
export const HAS_ENCRYPTED_SQL = `SELECT (${[...NONEMPTY.map((t) => `EXISTS (SELECT 1 FROM ${t})`), ...Object.entries(NOTNULL).map(([t, c]) => `EXISTS (SELECT 1 FROM ${t} WHERE ${c.map((x) => `${x} IS NOT NULL`).join(' OR ')})`)].join(' OR ')}) AS x`;

/** İlk kurulum: anahtar üretir. hasData: veritabanında şifreli kayıt varsa üretmez (eski veri açılamaz olurdu). */
export function createKeys({ hasData }) {
  if (hasData) throw new Error(`Veritabanında şifreli müşteri verisi var ama anahtar yok (${KEY_FILE}). Yedekteki anahtarı geri koyun; yeni anahtar üretilmedi.`);
  if (process.env.DATA_KEYS || process.env.INDEX_KEY) throw new Error('DATA_KEYS ve INDEX_KEY birlikte tanımlanmalı ya da ikisi de boş bırakılmalı.');
  if (!process.env.KEY_DIR && (!existsSync(DIR) || statSync(DIR).dev === statSync(dirname(DIR)).dev)) throw new Error(`${DIR} kalıcı birim değil. Easypanel'de Mount > Volume olarak ${DIR} bağlayın ya da DATA_KEYS ve INDEX_KEY tanımlayın.`);
  writeFileSync(KEY_FILE, JSON.stringify({ DATA_KEYS: `k1:${randomBytes(32).toString('base64')}`, INDEX_KEY: randomBytes(32).toString('base64') }), { mode: 0o600, flag: 'wx' });
  return loadKeys();
}

loadKeys();
