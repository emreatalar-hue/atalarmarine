// Arama ve yapay zekâ tarayıcılarının izlenmesi: gün + tarayıcı + sayfa türü başına istek sayısı. Adres, IP ya da ziyaretçi bilgisi tutulmaz.
// Sayım, yanıt gönderildikten sonra (Node'un "http.server.response.finish" kanalı) bellekte yapılır; dakikada bir toplu yazılır.
// Hiçbir hata siteye ulaşmaz. Kimlik yalnız tarayıcının kendini tanıttığı user-agent yazısına dayanır, doğrulanmaz.
import { many, query } from './db.js';

export const KEEP_DAYS = 90;
const FLUSH_MS = 60_000;
const MAX_KEYS = 2000; // veritabanı uzun süre kapalıysa bellek büyümesin (bir günde en çok 9 tarayıcı x 15 tür oluşur)

// Ad → user-agent içindeki belirteç. Apple'ın "Applebot-Extended" ve benzeri robots.txt adları ayrı istek göndermez.
export const BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'PerplexityBot', 'ClaudeBot', 'Applebot', 'YandexBot'];
const BOT_RE = new RegExp(`(${BOTS.join('|')})(?![a-z])`, 'i');
const NAME = new Map(BOTS.map((b) => [b.toLowerCase(), b]));
/** user-agent → tarayıcı adı ya da null. */
export const botName = (ua) => NAME.get(BOT_RE.exec(String(ua || '').slice(0, 400))?.[1].toLowerCase()) || null;

export const KINDS = {
  ana: 'Ana sayfa', kategori: 'Kategori', urun: 'Ürün', blog: 'Blog', bilgi: 'Bilgi sayfası', arama: 'Site içi arama', robots: 'robots.txt', harita: 'Site haritası',
  feed: 'Ürün listesi (feed)', gorsel: 'Görsel', dosya: 'Stil ve betik', diger: 'Diğer', yonlendirme: 'Yönlendirme (3xx)', yok: 'Bulunamadı (4xx)', hata: 'Sunucu hatası (5xx)',
};
const INFO = new Set(['/hakkimizda', '/iletisim', '/markalar', '/iade-ve-cayma', '/on-bilgilendirme', '/mesafeli-satis-sozlesmesi', '/uyelik-sozlesmesi', '/gizlilik', '/kvkk', '/cerez-politikasi', '/teklif']);
/** İstek yolu ve yanıt durumu → sayfa türü (KINDS anahtarı). */
export function pageKind(url, status = 200) {
  if (status >= 500) return 'hata';
  if (status >= 400) return 'yok';
  if (status >= 300 && status !== 304) return 'yonlendirme';
  const p = String(url || '/').split('?', 1)[0];
  if (p === '/') return 'ana';
  if (p === '/robots.txt') return 'robots';
  if (p === '/sitemap.xml') return 'harita';
  if (p.startsWith('/feed/')) return 'feed';
  if (p.startsWith('/_next/') || /\.(?:js|css|woff2?|webmanifest)$/.test(p)) return 'dosya';
  if (p.startsWith('/img/') || /\.(?:webp|png|jpe?g|svg|ico|avif|gif)$/.test(p)) return 'gorsel';
  if (p.startsWith('/urun/')) return 'urun';
  if (p.startsWith('/kategori/')) return 'kategori';
  if (p === '/blog' || p.startsWith('/blog/')) return 'blog';
  if (p === '/ara') return 'arama';
  return INFO.has(p) ? 'bilgi' : 'diger';
}

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' });
let counts = new Map(); // 'gün|tarayıcı|tür' → sayı

export function countHit(ua, url, status, now = new Date()) {
  const bot = botName(ua);
  if (!bot) return false;
  const key = `${dayFormat.format(now)}|${bot}|${pageKind(url, status)}`;
  if (!counts.has(key) && counts.size >= MAX_KEYS) return false;
  counts.set(key, (counts.get(key) || 0) + 1);
  return true;
}

/** Bellekteki sayıları tek sorguyla yazar; yazılamazsa sayılar bellekte kalır, sonraki dakikada yeniden denenir. */
export async function flushHits() {
  if (!counts.size) return 0;
  const batch = counts;
  counts = new Map();
  const rows = [...batch].map(([k, n]) => [...k.split('|'), n]);
  try {
    await query(
      `INSERT INTO crawler_hits (day, bot, kind, hits) SELECT * FROM unnest($1::date[], $2::text[], $3::text[], $4::int[])
       ON CONFLICT (day, bot, kind) DO UPDATE SET hits = crawler_hits.hits + EXCLUDED.hits`,
      [0, 1, 2, 3].map((i) => rows.map((r) => r[i]))
    );
    return rows.length;
  } catch (err) {
    for (const [k, n] of batch) if (counts.has(k) || counts.size < MAX_KEYS) counts.set(k, (counts.get(k) || 0) + n);
    throw err;
  }
}

/** Sunucu açılışında bir kez (instrumentation.js). */
export async function startCrawlerLog() {
  if (globalThis.__amTarayici) return;
  globalThis.__amTarayici = true;
  const { subscribe } = await import('node:diagnostics_channel');
  subscribe('http.server.response.finish', ({ request, response }) => {
    try {
      countHit(request.headers['user-agent'], request.url, response.statusCode);
    } catch { /* sayım hiçbir isteği etkilemez */ }
  });
  let busy = false;
  setInterval(async () => {
    if (busy) return;
    busy = true;
    await flushHits().catch((err) => console.error('[tarayici]', err.message));
    busy = false;
  }, FLUSH_MS).unref();
}

/** Yönetim sayfası: son `days` günün satırları, yeni günden eskiye. */
export const crawlerRows = (days = KEEP_DAYS) =>
  many(
    `SELECT to_char(day, 'YYYY-MM-DD') AS day, (now() AT TIME ZONE 'Europe/Istanbul')::date - day AS ago, bot, kind, hits
       FROM crawler_hits WHERE day > (now() AT TIME ZONE 'Europe/Istanbul')::date - $1::int ORDER BY day DESC, bot, hits DESC`,
    [days]
  );

/** Eski günler silinir (eşitleme işçisi, günde bir). */
export const purgeHits = () => query(`DELETE FROM crawler_hits WHERE day <= (now() AT TIME ZONE 'Europe/Istanbul')::date - $1::int`, [KEEP_DAYS]);
