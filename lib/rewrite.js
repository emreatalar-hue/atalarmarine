// Özgün ürün açıklamaları. İki kaynak:
//  1) data/descriptions.json: elle yazılmış açıklamalar (ürün koduna göre). Her zaman önceliklidir.
//  2) ANTHROPIC_API_KEY tanımlıysa: kalan ürünler kaynak açıklamalarına sadık kalınarak yeniden yazılır.
// Her iki durumda da kaynak metin (source_desc_html) saklanır; kaynakta açıklama değişirse ürün yeniden yazılır.
import { removedSkus } from './removed.js';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import sanitizeHtml from 'sanitize-html';
import { query, many } from './db.js';
import groups from './sync/groups.js';
import { SKU_IS, SKU_IN } from './sku-alias.js';
import { BIREBIR } from './sync/birebir.js';
import { CESIT_METIN } from './sync/cesit-duzelt.js';

const NOTE = '<p><strong>Liman kaydı yapılmaz.</strong></p>';
// Bağlantıya yalnızca elle yazılmış açıklamalarda (data/descriptions.json, ör. üreticinin teknik veri föyü) izin verilir:
// yalnızca https adresi (göreli ve "//" ile başlayan adresler de silinir), yeni sekmede açılır. Model çıktısında bağlantı silinir.
const clean = (html, links = false) =>
  sanitizeHtml(String(html || ''), {
    allowedTags: ['p', 'h2', 'h3', 'ul', 'li', 'strong', ...(links ? ['a'] : [])],
    allowedAttributes: links ? { a: ['href', 'target', 'rel'] } : {},
    allowedSchemes: ['https'],
    allowProtocolRelative: false,
    transformTags: links ? { a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener nofollow' }) } : {},
  }).trim();
const plainText = (html) => sanitizeHtml(String(html || '').replace(/<(br|\/p|\/li|\/h\d|\/tr)\s*\/?>/gi, '\n'), { allowedTags: [], allowedAttributes: {} }).replace(/[ \t ]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
const labels = Object.fromEntries(groups.map((g) => [g.slug, g.name]));

/** Yeni metne, kaynakta bulunan zorunlu ibareyi ve açıklama görsellerini ekler. */
function compose(product, html, short, links = false) {
  const hasNote = String(product.source_desc_html).includes('Liman kaydı yapılmaz');
  const images = (String(product.source_desc_html).match(/<img[^>]+>/gi) || []).slice(0, 8).map((i) => `<p>${i}</p>`).join('');
  return {
    html: (hasNote ? NOTE : '') + clean(html, links).replace(/<p>(?:<strong>)?\s*Liman kaydı yapılmaz\.?\s*(?:<\/strong>)?<\/p>/gi, '') + images,
    short: (hasNote ? NOTE : '') + (short ? `<p>${sanitizeHtml(String(short).slice(0, 320), { allowedTags: [], allowedAttributes: {} })}</p>` : ''),
  };
}

/** data/images.json: ürün koduna göre elle bulunmuş fotoğraflar (kaynakta fotoğrafı olmayan ya da bozuk olan ürünler için). */
export async function applyManualImages(log = () => {}) {
  let data;
  try {
    data = JSON.parse(await readFile(new URL('../data/images.json', import.meta.url), 'utf8'));
  } catch {
    return 0;
  }
  let applied = 0;
  for (const [sku, list] of Object.entries(data)) {
    const images = [].concat(list).filter((u) => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u)).slice(0, 6);
    if (!images.length) continue;
    const r = await query(
      `UPDATE products SET images = $2::jsonb, thumb = $3, photo_source = 'manual', updated_at = now()
        WHERE ${SKU_IS('$1')} AND images IS DISTINCT FROM $2::jsonb`,
      [sku, JSON.stringify(images), images[0]]
    );
    applied += r.rowCount;
  }
  if (applied) log(`Elle bulunan fotoğraflar ${applied} ürüne uygulandı.`);
  return applied;
}

/** data/descriptions.json ve data/urun-metin/*.json: { SKU: { short, html } }. Bozuk dosya atlanır. */
async function manualTexts() {
  const dir = new URL('../data/urun-metin/', import.meta.url);
  const files = [new URL('../data/descriptions.json', import.meta.url), ...(await readdir(dir).catch(() => [])).filter((f) => f.endsWith('.json')).sort().map((f) => new URL(f, dir))];
  const out = {};
  for (const f of files) {
    try {
      Object.assign(out, JSON.parse(await readFile(f, 'utf8')));
    } catch (err) {
      console.error(`[metin] ${f.pathname.split('/').pop()} okunamadı: ${err.message}`);
    }
  }
  // Aksesuar ve parça çeşitlerinin kendi kısa metni (data/cesit-duzelt.json) aynı sayfanın ana ürün metninden önce gelir.
  return Object.assign(out, CESIT_METIN);
}

const OGUT = /<h2>Seçerken<\/h2><p>[^<]*<\/p>/;

/** data/descriptions.json içindeki açıklamaları uygular. Dosya ya da ürünün kaynak metni değişmediyse dokunmaz. */
export async function applyManualDescriptions(log = () => {}) {
  const data = await manualTexts();
  let applied = 0;
  // "@<sayfa>" anahtarı: Marintek ürün sayfasının tüm çeşitlerine aynı metin (çeşide özgü ölçüler teknik tabloda ve adda durur).
  const bySlug = new Map();
  if (Object.keys(data).some((k) => k.startsWith('@'))) {
    for (const r of await many("SELECT id, sku, source_desc_html, description_html, rewritten, rewrite_hash, source_url FROM products WHERE source = 'marintek'")) {
      const s = /\/urun\/([a-z0-9-]+)\//.exec(r.source_url || '')?.[1];
      if (s && !BIREBIR.has(r.sku) && !Object.hasOwn(CESIT_METIN, r.sku)) (bySlug.get(s) || bySlug.set(s, []).get(s)).push(r);
    }
  }
  for (const [sku, entry] of Object.entries(data)) {
    if (!entry?.html || BIREBIR.has(sku)) continue;
    const hash = createHash('sha256').update(JSON.stringify(entry)).digest('hex');
    if (sku.startsWith('@')) {
      const ids = (bySlug.get(sku.slice(1)) || []).filter((r) => !r.rewritten || r.rewrite_hash !== hash).map((r) => r.id);
      if (!ids.length) continue;
      const out = compose({ source_desc_html: '' }, entry.html, entry.short, true);
      // "Seçerken" öğüdü Emre'nin kararıyla (2026-12-26) korunur: üründe duran öğüt yeni metnin sonuna eklenir.
      if (entry.ogut) {
        const own = new Map((bySlug.get(sku.slice(1)) || []).map((r) => [r.id, r.description_html]));
        for (const id of ids) {
          const advice = OGUT.exec(own.get(id) || '')?.[0] || '';
          applied += (await query('UPDATE products SET description_html = $2, short_html = $3, rewritten = true, rewrite_hash = $4, rewrite_fail = 0, updated_at = now() WHERE id = $1', [id, out.html + advice, out.short, hash])).rowCount;
        }
        continue;
      }
      applied += (await query('UPDATE products SET description_html = $2, short_html = $3, rewritten = true, rewrite_hash = $4, rewrite_fail = 0, updated_at = now() WHERE id = ANY($1::uuid[])', [ids, out.html, out.short, hash])).rowCount;
      continue;
    }
    // Eski kodla yazılmış girdi (kodu değişen ürün, lib/sku-alias.js) aynı ürüne uygulanır.
    // Yerine yenisi eklenen eski ürün (source 'replaced') açıklamayla yeniden görünür yapılmaz.
    const rows = await many(`SELECT id, source_desc_html, description_html FROM products WHERE ${SKU_IS('$1')} AND source <> 'replaced' AND (rewritten = false OR rewrite_hash IS DISTINCT FROM $2)`, [sku, hash]);
    for (const p of rows) {
      const out = compose(p, entry.html, entry.short, true);
      // Çeşidin kendi metninde öğüt korunur, gizli ürün açılmaz (metin yalnız ana ürününkinin yerine geçer).
      if (entry.ogut) out.html += OGUT.exec(p.description_html || '')?.[0] || '';
      await query('UPDATE products SET description_html = $2, short_html = $3, rewritten = true, rewrite_hash = $4, rewrite_fail = 0, pending = (pending AND $5::boolean), updated_at = now() WHERE id = $1', [p.id, out.html, out.short, hash, Boolean(entry.ogut)]);
      applied++;
    }
  }
  if (applied) log(`Elle yazılmış ${applied} ürün açıklaması uygulandı.`);
  return applied;
}

const SYSTEM = `Sen deneyimli bir Türkçe e-ticaret metin yazarısın. Sana verilen ürün bilgisinden atalarmarine.com için ürün açıklaması yazacaksın.
Kurallar:
- Mevcut açıklamaya sadık kal: yalnızca kaynakta bulunan bilgileri kullan. Yeni özellik, ölçü, kapasite, güç, garanti süresi, kullanım alanı ya da rakam uydurma. Emin olmadığın bilgiyi yazma. Kaynaktaki rakamları ve birimleri değiştirme.
- Metin özgün ve doğal olsun: kaynak cümleleri kopyalama, kendi cümlelerinle yeniden kur. Bir insanın yazdığı gibi yalın ve akıcı yaz; abartılı reklam dili, ünlem ve boş övgü kullanma.
- Arama motorları için ürün adını ve insanların arayacağı doğal ifadeleri metne doğal biçimde yerleştir; anahtar kelime yığma.
- Fiyat, kargo, stok, kampanya, hediye, telefon, mağaza ya da başka site adı ve bağlantı yazma. Kaynaktaki bozuk karakterleri (ör. harf yerine "?") düzelt.
- Kaynak çok kısaysa uydurmadan kısa yaz.
Çıktı biçimi (başka hiçbir şey yazma):
KISA: ürünü 1-2 cümlede anlatan, en fazla 300 karakterlik özet
---
HTML gövde: bir giriş paragrafı, ardından <h2> başlıklı 2-4 bölüm (ne işe yarar, öne çıkan özellikler <ul> ile, kaynakta varsa "Teknik bilgiler" <ul> ile). En fazla 350 kelime. Yalnızca p, h2, ul, li, strong etiketlerini kullan.`;

async function callModel(user) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    signal: AbortSignal.timeout(90_000),
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': process.env.ANTHROPIC_VERSION || '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.REWRITE_MODEL || 'claude-haiku-5-5', max_tokens: Math.floor(Number(process.env.REWRITE_MAX_TOKENS)) > 0 ? Math.floor(Number(process.env.REWRITE_MAX_TOKENS)) : 4096, system: SYSTEM, messages: [{ role: 'user', content: user }] }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(`API ${res.status}: ${body?.error?.message || ''}`), { status: res.status });
  const text = (body?.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  if (!text) throw new Error('API boş yanıt döndü.');
  if (body.stop_reason && body.stop_reason !== 'end_turn') throw new Error(`Yanıt yarıda kesildi (${body.stop_reason}).`);
  return text;
}

/** Sıradaki ürünleri (önce stoktakiler, pahalıdan ucuza) yeniden yazar. API anahtarı yoksa hiçbir şey yapmaz. */
export async function rewriteBatch(limit = Math.max(1, Number(process.env.REWRITE_BATCH) || 4), log = () => {}) {
  if (!process.env.ANTHROPIC_API_KEY) return 0;
  // Elle yazılmış açıklaması olan ürünler ve kaynak metni çok kısa olanlar (sadık kalınacak içerik yok) atlanır. KBK ürünlerinin
  // açıklaması zaten bizim yazdığımız kod/uyum metnidir (lib/sync/kbk.js); yeniden yazımda uyum bilgisi uydurulmasın diye atlanır.
  // Teklif kataloğunun (teklif, dıştan takma motorlar) açıklaması zaten özgün metindir (data/marine-outboards.json); yeniden yazılmaz.
  let manual = Object.keys(await manualTexts()).map((x) => x.toUpperCase());
  // Kaldırılan ürünler (data/removed.json) yeniden yazılmaz: yazım ürünü görünür yapardı (pending = false).
  manual = manual.concat(await removedSkus());
  manual = manual.concat([...BIREBIR]);
  // marintek.store ürünleri (binlerce, açıklaması birebir yayında) düşük öncelikli: diğer tüm ürünlerden sonra sıraya girer
  // (Emre'nin kararı, 2026-12-21); hız mevcut düzendir (5 dakikada REWRITE_BATCH ürün).
  const rows = await many(
    `SELECT id, sku, name, group_slug, attrs, source_desc_html FROM products
      WHERE rewritten = false AND rewrite_fail < 3 AND length(source_desc_html) > 200 AND NOT ${SKU_IN('$2::text[]')}
        AND source NOT IN ('kbk', 'replaced', 'teklif', 'deka')
      ORDER BY coalesce(hold_pending, pending) DESC, (source = 'marintek'), (source = 'bati'), in_stock DESC, price DESC LIMIT $1`,
    [limit, manual]
  );
  let done = 0;
  for (const p of rows) {
    const specs = Object.entries(p.attrs || {}).map(([k, v]) => `- ${k}: ${[].concat(v).join(', ')}`).join('\n');
    const user = `Ürün adı: ${p.name}\nKategori: ${labels[p.group_slug] || ''}\n${specs ? `Özellikler:\n${specs}\n` : ''}Kaynak açıklama:\n${plainText(p.source_desc_html).replace(/Liman kaydı yapılmaz\.?/g, '').slice(0, 6000)}`;
    try {
      const out = await callModel(user);
      const parts = out.split(/^\s*---\s*$/m);
      if (parts.length < 2) throw new Error('Yanıt beklenen biçimde değil.');
      const short = plainText(parts[0]).replace(/^\s*KISA:\s*/u, '');
      const html = clean(parts.slice(1).join('\n').trim().replace(/^```[a-z]*\s*|\s*```$/gi, ''));
      if (plainText(html).length < 80) throw new Error('Yanıt beklenen biçimde değil.');
      const composed = compose(p, html, short);
      // Yazım sürerken kaynak metin değiştiyse ya da ürün başka yoldan yazıldıysa sonuç kaydedilmez.
      const saved = await query('UPDATE products SET description_html = $2, short_html = $3, rewritten = true, rewrite_hash = NULL, rewrite_fail = 0, pending = false, updated_at = now() WHERE id = $1 AND rewritten = false AND source_desc_html = $4', [p.id, composed.html, composed.short, p.source_desc_html]);
      done += saved.rowCount;
    } catch (err) {
      log(`Açıklama yazılamadı (${p.sku}): ${err.message}`);
      // Yalnızca ürüne bağlı hatalar (biçim hatası, 400) sayılır. Anahtar, limit, sunucu ya da ağ sorununda
      // ürün cezalandırılmaz; tur bırakılır ve sonraki turda yeniden denenir.
      const productFault = (err.status === undefined && err.name !== 'TimeoutError' && err.name !== 'AbortError' && err.name !== 'TypeError') || err.status === 400;
      if (!productFault) break;
      await query('UPDATE products SET rewrite_fail = rewrite_fail + 1 WHERE id = $1', [p.id]);
    }
  }
  if (done) log(`${done} ürün açıklaması yeniden yazıldı.`);
  return done;
}
