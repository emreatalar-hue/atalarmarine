// Ürün sayfası sayacı (components/ViewCount.js). Gövde: ürünün adresi (slug). Yalnız günlük toplam yazılır (lib/sayac.js).
// Aynı bağlantıdan aynı ürün yarım saatte bir kez sayılır; bu eşleme yalnız süreç belleğindedir, veritabanına ya da günlüğe yazılmaz.
import { clientIp } from '@/lib/ip.js';
import { memLimiter } from '@/lib/mem-limit.js';
import { sameOrigin } from '@/lib/security.js';
import { countView, SLUG_RE } from '@/lib/sayac.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const once = memLimiter({ limit: 1, windowMs: 30 * 60_000, max: 20_000 });
const perIp = memLimiter({ limit: 60, windowMs: 10 * 60_000 });
const done = (status = 204) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });

export async function POST(request) {
  if (!sameOrigin(request)) return done(403);
  if (Number(request.headers.get('content-length') || 0) > 200) return done(413);
  const slug = (await request.text().catch(() => '')).slice(0, 200).trim();
  if (!SLUG_RE.test(slug)) return done(400);
  const ip = clientIp(request.headers) || '-';
  if (!perIp(ip) || !once(`${ip}|${slug}`)) return done();
  try {
    await countView(slug);
  } catch (err) {
    console.error('[sayac]', err.message);
  }
  return done();
}
