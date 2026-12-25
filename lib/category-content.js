// Kategori sayfası içeriği: data/kategori/<grup-slug>.json (biçim: tasarim/ICERIK-BICIMI.md). Dosya ya da alan eksikse boş değer döner;
// bozuk dosya sayfayı düşürmez. Metinler düz yazıdır, React ile kaçışlı basılır. Görsel: public/kategori/<slug>.webp (varsa).
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const SLUG = /^[a-z0-9-]{1,60}$/;
const DIR = path.join(process.cwd(), 'data', 'kategori');
const IMG_DIR = path.join(process.cwd(), 'public', 'kategori');

const str = (v, max = 4000) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const strs = (v) => (Array.isArray(v) ? v : typeof v === 'string' ? [v] : []).map((x) => str(x)).filter(Boolean);
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) : []);

const EMPTY = Object.freeze({ h1: '', title: '', description: '', giris: [], karsilastirma: [], bloklar: [], sss: [], altlar: {} });

/** Ham JSON'u denetleyip düzgün biçime çevirir (eksik / yanlış türdeki alanlar atılır). */
export function normalizeContent(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return EMPTY;
  const altlar = {};
  if (raw.altlar && typeof raw.altlar === 'object' && !Array.isArray(raw.altlar)) {
    for (const [k, v] of Object.entries(raw.altlar)) {
      if (SLUG.test(k) && v && typeof v === 'object') altlar[k] = { kisa: str(v.kisa, 400), giris: strs(v.giris) };
    }
  }
  return {
    h1: str(raw.h1, 120),
    title: str(raw.title, 90),
    description: str(raw.description, 200),
    giris: strs(raw.giris),
    // Hücre sayısı başlık sayısına uymayan satırlar başlık sayısına tamamlanır (tablo kaymasın).
    karsilastirma: list(raw.karsilastirma)
      .map((t) => {
        const sutunlar = strs(t.sutunlar);
        const satirlar = (Array.isArray(t.satirlar) ? t.satirlar : [])
          .filter(Array.isArray)
          .map((r) => sutunlar.map((_, i) => str(r[i] == null ? '' : String(r[i]), 400)))
          .filter((r) => r.some(Boolean));
        return { baslik: str(t.baslik, 160), aciklama: str(t.aciklama), sutunlar, satirlar, not: str(t.not) };
      })
      .filter((t) => t.sutunlar.length > 1 && t.satirlar.length),
    bloklar: list(raw.bloklar)
      .map((b) => ({ baslik: str(b.baslik, 160), paragraflar: strs(b.paragraflar), liste: strs(b.liste) }))
      .filter((b) => b.baslik && (b.paragraflar.length || b.liste.length)),
    sss: list(raw.sss).map((x) => ({ s: str(x.s, 300), c: str(x.c) })).filter((x) => x.s && x.c),
    altlar,
  };
}

const cache = new Map(); // slug → { mtime, value }
/** Kategori içeriği. Dosya değişirse (içerik güncellenince) yeniden okunur. */
export function categoryContent(slug) {
  if (!SLUG.test(String(slug || ''))) return EMPTY;
  const file = path.join(DIR, `${slug}.json`);
  try {
    const mtime = statSync(file).mtimeMs;
    const hit = cache.get(slug);
    if (hit?.mtime === mtime) return hit.value;
    const value = normalizeContent(JSON.parse(readFileSync(file, 'utf8')));
    cache.set(slug, { mtime, value });
    return value;
  } catch {
    return EMPTY;
  }
}

/** Kategori görseli adresi ya da '' (dosya yoksa; çağıran ürün fotoğrafına düşer). */
export function categoryImage(slug) {
  return SLUG.test(String(slug || '')) && existsSync(path.join(IMG_DIR, `${slug}.webp`)) ? `/kategori/${slug}.webp` : '';
}

// Başlık fotoğrafında kırpma odağı (object-position): geniş ve dar ekran. Yazmayanlar ortalanır.
const FOCUS = {
  'su-alti-scooter': ['50% 0', '50% 50%'],
  'tekne-yelken': ['50% 50%', '50% 88%'],
  'tekne-su-sporu': ['50% 50%', '50% 62%'],
  'tekne-demirleme-rihtim': ['50% 50%', '50% 72%'],
  'tekne-kabin': ['50% 50%', '50% 38%'],
};
/**
 * Kategori başlık fotoğrafı: { src, wide, pos, posWide } ya da null. wide: dar ekrandaki yatay başlık için public/kategori/<slug>-genis.webp
 * (varsa); ürün ya da kişi kesilmesin diye ayrı kırpılmıştır.
 */
export function categoryPhoto(slug) {
  const src = categoryImage(slug);
  if (!src) return null;
  const [pos = '', posWide = ''] = FOCUS[slug] || [];
  return { src, wide: categoryImage(`${slug}-genis`), pos, posWide };
}

/** Sık sorulan sorular için FAQPage JSON-LD ya da null. */
export function faqLd(sss) {
  if (!sss?.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: sss.map((x) => ({ '@type': 'Question', name: x.s, acceptedAnswer: { '@type': 'Answer', text: x.c } })),
  };
}

const foldWord = (s) => String(s || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, (c) => 'cgiosu'['çğıöşü'.indexOf(c)]);
const stems = (s) => foldWord(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3 || w === 'jel' || w === 'agm').map((w) => w.slice(0, 6));
/**
 * Ürün sayfasındaki "Bu grupta nasıl seçilir?" bloğu: alt kategori girişi ve o alt kategoriyi anlatan karşılaştırma tablosu.
 * Tablo, alt kategori adındaki sözcüklerin başlıkta (3 puan) ya da hücrelerde (1 puan) geçmesine göre seçilir; ilgisi yoksa table null olur
 * (ilgisiz tabloya bağlantı verilmez). → { giris: [], table: { n, baslik } | null, guide } ya da null.
 */
export function subgroupGuide(slug, sub, name = '') {
  const c = categoryContent(slug);
  const giris = c.altlar[sub]?.giris || [];
  if (!giris.length) return null;
  const words = [...new Set(stems(name))].filter((w) => !/^(ekipma|aksesu|malzem|sistem|urunle)/.test(w));
  const score = (t) => {
    const head = foldWord(`${t.baslik} ${t.aciklama}`);
    const cells = foldWord(t.satirlar.flat().join(' ') + t.sutunlar.join(' '));
    return words.reduce((s, w) => s + (head.includes(w) ? 3 : 0) + (cells.includes(w) ? 1 : 0), 0);
  };
  const best = c.karsilastirma.map((t, i) => ({ n: i + 1, baslik: t.baslik, s: score(t) })).sort((a, b) => b.s - a.s || a.n - b.n)[0];
  return { giris, table: best?.s > 0 && best.baslik ? { n: best.n, baslik: best.baslik } : null, guide: c.bloklar.length > 0 };
}
