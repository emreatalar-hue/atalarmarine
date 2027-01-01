// Arama ve yapay zekâ tarayıcısı sayacı: ad ve sayfa türü ayrımı, toplu yazma, hata dayanıklılığı, kişisel veri yokluğu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const url = process.env.TEST_DATABASE_URL;
const T = await import('../lib/tarayici.js');

test('tarayıcı adı user-agent yazısından bulunur; ziyaretçi sayılmaz', () => {
  for (const [ua, name] of [
    ['Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)', 'Googlebot'],
    ['Googlebot-Image/1.0', 'Googlebot'],
    ['Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)', 'Bingbot'],
    ['Mozilla/5.0; compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot', 'OAI-SearchBot'],
    ['Mozilla/5.0; compatible; ChatGPT-User/1.0; +https://openai.com/bot', 'ChatGPT-User'],
    ['Mozilla/5.0; compatible; GPTBot/1.2; +https://openai.com/gptbot', 'GPTBot'],
    ['Mozilla/5.0 (compatible; PerplexityBot/1.0)', 'PerplexityBot'],
    ['Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)', 'ClaudeBot'],
    ['Mozilla/5.0 (Macintosh) Version/17.4 Safari/605.1.15 (Applebot/0.1)', 'Applebot'],
    ['Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)', 'YandexBot'],
    ['Mozilla/5.0 (Windows NT 10.0) Chrome/130.0 Safari/537.36', null],
    ['', null], [undefined, null], ['x'.repeat(5000), null],
  ]) assert.equal(T.botName(ua), name, String(ua).slice(0, 60));
});

test('sayfa türü yol ve duruma göre ayrılır; her türün adı var', () => {
  for (const [u, kind, status] of [
    ['/', 'ana'], ['/?q=1', 'ana'], ['/urun/x-1', 'urun'], ['/kategori/sisme-bot?sayfa=2', 'kategori'], ['/kategori/sisme-bot.webp', 'gorsel'], ['/blog', 'blog'], ['/blog/x', 'blog'],
    ['/robots.txt', 'robots'], ['/sitemap.xml', 'harita'], ['/feed/google.xml', 'feed'], ['/img/1', 'gorsel'], ['/_next/static/a.js', 'dosya'], ['/kvkk', 'bilgi'], ['/ara?q=x', 'arama'],
    ['/sepet', 'diger'], ['/urun/yok', 'yok', 404], ['/urun/eski', 'yonlendirme', 308], ['/', 'hata', 500], ['/', 'ana', 304],
  ]) {
    assert.equal(T.pageKind(u, status), kind, u);
    assert.ok(T.KINDS[kind]);
  }
});

test('tabloda yalnız gün, tarayıcı, tür ve sayı var; sayım yanıttan sonra yapılır', () => {
  const t = /CREATE TABLE IF NOT EXISTS crawler_hits \(([\s\S]*?)\n\);/.exec(read('db/schema.sql'))[1];
  assert.deepEqual([...t.matchAll(/^ {2}([a-z]+) /gm)].map((m) => m[1]), ['day', 'bot', 'kind', 'hits']);
  const src = read('lib/tarayici.js');
  assert.match(src, /http\.server\.response\.finish/);
  assert.doesNotMatch(src, /remoteAddress|forwarded|clientIp/);
  assert.match(read('app/admin/tarayicilar/page.js'), /await requireAdminPage\(\)/);
  assert.match(read('components/AdminNav.js'), /\/admin\/tarayicilar/);
  assert.match(read('scripts/sync.mjs'), /purgeHits\(\)\.catch/);
});

test('veritabanı: toplu yazılır, eklenir; hata olursa sayılar kaybolmaz; 90 günden eskisi silinir', { skip: !url && 'TEST_DATABASE_URL yok' }, async () => {
  process.env.DATABASE_URL = url;
  const { query, one, pool } = await import('../lib/db.js');
  const bot = 'Mozilla/5.0 (compatible; GPTBot/1.2)';
  const now = new Date();
  const total = async () => (await one("SELECT coalesce(sum(hits), 0)::int AS n FROM crawler_hits WHERE bot = 'GPTBot'")).n;
  try {
    await query('DELETE FROM crawler_hits');
    assert.equal(T.countHit('Chrome', '/', 200, now), false);
    for (let i = 0; i < 3; i++) T.countHit(bot, '/urun/a', 200, now);
    T.countHit(bot, '/blog/a', 200, now);
    assert.equal(await T.flushHits(), 2);
    assert.equal(await total(), 4);
    T.countHit(bot, '/urun/b', 200, now);
    await query('ALTER TABLE crawler_hits RENAME TO crawler_hits_x');
    await assert.rejects(T.flushHits());
    await query('ALTER TABLE crawler_hits_x RENAME TO crawler_hits');
    T.countHit(bot, '/urun/b', 200, now);
    await T.flushHits();
    assert.equal(await total(), 6);
    assert.equal(await T.flushHits(), 0);
    await query("INSERT INTO crawler_hits VALUES ((now() AT TIME ZONE 'Europe/Istanbul')::date - 90, 'GPTBot', 'ana', 5), ((now() AT TIME ZONE 'Europe/Istanbul')::date - 89, 'GPTBot', 'ana', 7)");
    assert.equal((await T.crawlerRows()).reduce((n, r) => n + r.hits, 0), 13);
    await T.purgeHits();
    assert.equal(await total(), 13);
  } finally {
    await query('DELETE FROM crawler_hits').catch(() => {});
    await pool().end();
  }
});
