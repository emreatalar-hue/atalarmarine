import { aracKategori } from '@/lib/araclar.js';
import { catThumb } from '@/lib/kategori-gorsel.js';
import SafeImg from '@/components/SafeImg.js';
import Vitrin from '@/components/Vitrin.js';
import ScrollRow from '@/components/ScrollRow.js';
import { feeText, nbspTL, priceText, thresholdText } from '@/lib/ui-money.js';
import { groupLabels } from '@/lib/catalog.js';
import groups from '@/lib/sync/groups.js';
import subTexts from '@/data/subgroup-texts.json';
import { pageHref, isFiltered, isMinorSub, brandKey, logoKey } from '@/lib/rows.js';
import { plainText } from '@/lib/seo.js';
import { brandLogos } from '@/lib/brand-logos.js';
import { shipBySentence } from '@/lib/ship-date.js';
import { QUOTE_LABEL } from '@/lib/quote-only.js';

const allLabels = Object.fromEntries(groups.map((g) => [g.slug, g.name]));
const nf = new Intl.NumberFormat('tr-TR');

/** Karşılaştırma tablosu: geniş ekranda tablo, dar ekranda her satır bir kart (sütun adı hücrenin yanında yazar). */
export function StackTable({ head, rows, caption }) {
  return (
    <div className="am-stack-in"><table className="am-stack">
      {caption && <caption className="pk-sr">{caption}</caption>}
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j} data-l={head[j]}><span>{c || 'Belirtilmemiş'}</span></td>))}</tr>
        ))}
      </tbody>
    </table></div>
  );
}

// Eşleşmede ayırt etmeyen sözcükler dışarıda kalır; sözcükler ekten arınsın diye ilk 5 harfle karşılaştırılır.
const stems = (s) => [...new Set(brandKey(s).split(/[^a-z0-9]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 5)))].filter((w) => !/^(ekipm|akses|malze|siste|urunl|tekne|motor|marin|deniz)/.test(w));
/** Rehber bölümlerinin görselleri: ilk bölümde kategori fotoğrafı, diğerlerinde metinde adı geçen alt kategorinin ürün fotoğrafı (her biri bir kez). */
function guidePhotos(blocks, subs, thumbs, groupUrl, image) {
  const used = new Set();
  return blocks.map((b, i) => {
    if (i === 0 && image) return { src: image.src, photo: true };
    const head = ` ${brandKey(b.baslik)}`;
    const text = ` ${brandKey([...b.paragraflar, ...b.liste].join(' '))}`;
    const best = subs.filter((s) => thumbs[s.slug] && !used.has(s.slug) && !isMinorSub(s.slug)).map((s) => {
      const w = stems(s.name);
      const share = (t) => (w.length ? w.filter((x) => t.includes(` ${x}`)).length / w.length : 0);
      return { s, hit: share(head) * 2 + share(text) };
    }).sort((x, y) => y.hit - x.hit)[0];
    if (!best || best.hit < 1) return null;
    used.add(best.s.slug);
    return { src: thumbs[best.s.slug], href: `${groupUrl}/${best.s.slug}`, name: best.s.name };
  });
}

/**
 * Kategori ya da alt kategori sayfası (düzen: tasarim/AGRIEURO-DUZENI.md): bölüm listesi, başlık ve giriş, alt kategori kartları, marka şeridi,
 * süzgeçler ve ürün listesi, rehber. content: lib/category-content.js; image: kategori fotoğrafı (categoryPhoto) ya da null;
 * thumbs: { altSlug: fotoğraf, '': kategorinin fotoğrafı }; dept: { name, items } (lib/catalog.js departmentOf); picks: rehberdeki ürünler.
 * near: kategori boşken önerilen yakın kategoriler [{ href, name }].
 */
export default function CategoryView({ data, content, image = null, thumbs = {}, near = [], dept = null, picks = [] }) {
  const { category, subs, sub, rows, page = 1, pages = 1, filters = null } = data;
  // Fiyat teklifiyle satılan ürünler (lib/quote-only.js) "Satışta" rozetlidir: o kategoride sayılar "satışta" diye yazılır.
  const word = data.hasQuote ? 'satışta' : 'stokta';
  const groupUrl = `/kategori/${category.slug}`;
  const base = sub ? `${groupUrl}/${sub.slug}` : groupUrl;
  const count = sub ? subs.find((s) => s.slug === sub.slug)?.n ?? 0 : data.stock ?? 0;
  const alt = sub ? content.altlar[sub.slug] : null;
  // Giriş: içerik dosyası; yoksa veritabanındaki / alt kategori metinleri (düz metin).
  const oldSub = sub && Object.hasOwn(subTexts, category.slug) && Object.hasOwn(subTexts[category.slug], sub.slug) ? subTexts[category.slug][sub.slug] : '';
  const intro = sub
    ? (alt?.giris.length ? [...alt.giris] : [alt?.kisa || oldSub].filter(Boolean))
    : (content.giris.length ? [...content.giris] : [plainText(category.description_html)].filter(Boolean));
  // Tek uzun paragraf ürünleri aşağı itmesin: ilk cümlelerden sonra bölünür (kalanı "Devamını oku" ile açılır).
  if (intro.length === 1 && intro[0].length > 320) {
    const cut = intro[0].indexOf('. ', 170) + 1;
    if (cut > 0 && cut < intro[0].length - 60) intro.splice(0, 1, intro[0].slice(0, cut), intro[0].slice(cut + 1));
  }
  // Izgara görünümü içeriği daraltmaz: metinler yine gösterilir.
  const first = page === 1 && !isFiltered(filters && { ...filters, gorunum: undefined });
  // En çok ürünü olan alt kategori önce, ekipman ve aksesuar sonda: asıl gruplar ilk bakışta görünür.
  const cards = subs.filter((s) => s.slug !== 'diger').sort((a, b) => Number(isMinorSub(a.slug)) - Number(isMinorSub(b.slug)) || b.n - a.n);
  // Alt kategori sayfasında bulunulan kart başa gelir (vurgulu).
  const shownCards = sub ? [...cards.filter((s) => s.slug === sub.slug), ...cards.filter((s) => s.slug !== sub.slug)] : cards;
  // Hiç ürünü olmayan sayfa: liste ve süzgeç yerine yakın gruplara bağlantı.
  const empty = !(data.total > 0) && !isFiltered(filters);
  const others = sub ? [...cards.filter((s) => s.slug !== sub.slug).slice(0, 6).map((s) => ({ href: `${groupUrl}/${s.slug}`, name: s.name })), { href: groupUrl, name: `Bütün ${category.name} ürünleri` }] : near;
  const guide = first && !sub;
  const logos = brandLogos();
  // Şerit bütün markaları gösterir; marka seçiliyken seçimi değiştirir. Teklif ve stok süzgeçleri sıfırlanır (şerit sayfanın girişidir).
  const strip = (data.brands || []).filter((b) => b.name.length <= 22).sort((a, b) => Number(logos.includes(b.key)) - Number(logos.includes(a.key)) || b.n - a.n).slice(0, 24);
  const photos = guide ? guidePhotos(content.bloklar, cards, thumbs, groupUrl, image) : [];
  const toc = guide ? [
    ...content.karsilastirma.map((t, i) => [`#tablo-${i + 1}`, t.baslik || 'Karşılaştırma']),
    ...content.bloklar.map((b, i) => [`#bolum-${i + 1}`, b.baslik]),
    ...(picks.length > 1 ? [['#urun-secmeleri', 'Alt kategorilere göre ürünler']] : []),
    ...(content.sss.length ? [['#sorular', 'Sık sorulan sorular']] : []),
  ] : [];
  const ship = shipBySentence();
  // Yalnız teklifle satılan liste: fiyat ve kargo cümlesi yazılmaz.
  const onlyQuote = rows.length > 0 && rows.every((r) => r.quote);
  return (
    <div className="kt">
      <div className="pk-wrap kt-top">
        {dept?.items.length > 0 && (
          <nav className="kt-dept" aria-label={`${dept.name} kategorileri`}>
            <strong>{dept.name}</strong>
            <ul>
              {dept.items.map((c) => (
                <li key={c.slug}><a href={`/kategori/${c.slug}`} className={c.slug === category.slug ? 'is-on' : ''} aria-current={c.slug === category.slug && !sub ? 'page' : undefined}>
                  {catThumb(c.slug) ? <img src={catThumb(c.slug)} alt="" width="36" height="36" decoding="async" /> : <SafeImg src={c.thumb} alt="" width="36" height="36" widths={[240]} sizes="36px" decoding="async" />}<span>{c.name}</span>
                </a></li>
              ))}
            </ul>
          </nav>
        )}
        <nav className="pk-crumbs kt-crumbs" aria-label="Konum">
          <a href="/">Ana sayfa</a>{dept && <> <i aria-hidden="true">›</i> <span>{dept.name}</span></>} <i aria-hidden="true">›</i> {sub ? <a href={groupUrl}>{category.name}</a> : <span aria-current="page">{category.name}</span>}
          {sub && <> <i aria-hidden="true">›</i> <span aria-current="page">{sub.name}</span></>}
        </nav>
        <div className="kt-intro">
          <h1>{sub ? sub.name : content.h1 || category.name}{page > 1 && <small>, sayfa {page}</small>}</h1>
          {!empty && <p className="kt-lead">{nf.format(count)} ürün {word}, {onlyQuote ? 'güncel fiyat için teklif isteyin' : <>fiyatlara KDV dahil, <span>{thresholdText()} ve üzeri ürünlerde kargo ücretsiz</span></>}</p>}
          {/* Giriş yalnız 1. sayfada: diğer sayfalar aynı metni tekrar etmez. */}
          {first && intro.length > 0 && <p>{nbspTL(intro[0])}</p>}
          <div className="kt-jump">
            {first && intro.length > 1 && <details className="kt-read"><summary>Devamını oku</summary>{intro.slice(1).map((t, i) => <p key={i}>{nbspTL(t)}</p>)}</details>}
            {toc.length > 0 && <a href="#rehber">Seçim rehberi ve karşılaştırma</a>}
            {toc.length > 0 && content.sss.length > 0 && <a href="#sorular">Sık sorulan sorular</a>}
            {first && aracKategori(category.slug, sub?.slug).map((a) => <a key={a.slug} href={`/araclar/${a.slug}`}>{a.ad} hesaplama</a>)}
            {sub && content.bloklar.length > 0 && <a href={`${groupUrl}#rehber`}>{category.name} seçim rehberi</a>}
          </div>
        </div>
        {cards.length > 1 && (first || empty) && (
          <section className="kt-subs" aria-labelledby="alt-baslik">
            <h2 id="alt-baslik" className="pk-sr">Alt kategoriler</h2>
            <ScrollRow id="alt-kartlar" label="alt kategoriler">
              {shownCards.map((s, i) => (
                <li key={s.slug}><a href={`${groupUrl}/${s.slug}`} className={s.slug === sub?.slug ? 'is-on' : ''} aria-current={s.slug === sub?.slug ? 'page' : undefined}>
                  <b aria-label={`${s.n} ürün ${word}`}>{nf.format(s.n)}</b>
                  <SafeImg src={thumbs[s.slug]} alt="" width="180" height="160" widths={[240, 400]} sizes="180px" loading={i < 4 ? 'eager' : 'lazy'} decoding="async" />
                  <strong>{s.name.replace(/\//g, '/\u200b')}</strong>
                  {content.altlar[s.slug]?.kisa && <span>{content.altlar[s.slug].kisa}</span>}
                  <em aria-hidden="true">{s.slug === sub?.slug ? 'Bu sayfa' : 'Devamını oku'}</em>
                </a></li>
              ))}
            </ScrollRow>
          </section>
        )}
      </div>

      {!empty && strip.length > 1 && (
        <nav className="pk-wrap kt-brands" aria-label="Markalar">
          <ScrollRow id="marka-seridi" label="markalar">
            {strip.map((b) => (
              <li key={b.key}><a href={`${pageHref(base, 1, { marka: [b.key] })}#urunler`} className={b.on ? 'is-on' : ''} aria-label={`${b.name}: ${b.n} ürün`}>
                {logos.includes(logoKey(b.key)) ? <img src={`/ana/marka/${logoKey(b.key)}.webp`} width="110" height="50" alt="" decoding="async" /> : <span>{b.name}</span>}
              </a></li>
            ))}
          </ScrollRow>
        </nav>
      )}

      {empty ? (
        <section className="pk-wrap" id="urunler">
          <div className="am-empty kt-empty">
            <h2>Bu grupta şu an ürün yok</h2>
            <p>Aradığınız ürünü bize yazın, bulabilirsek haber verelim. İsterseniz yakın gruplara bakın:</p>
            <ul>{others.map((x) => <li key={x.href}><a href={x.href}>{x.name}</a></li>)}<li><a href="/iletisim">Bize ulaşın</a></li></ul>
          </div>
        </section>
      ) : (
        <Vitrin
          rows={rows}
          total={data.total ?? rows.length}
          variants={data.variants}
          stockCount={data.stockCount ?? rows.filter((r) => r.inStock).length}
          server={{ base, filters, brands: data.brands, facets: data.facets, page, pages, subs: cards.length > 1 ? cards.map((s) => ({ href: `${groupUrl}/${s.slug}`, name: s.name, n: s.n, thumb: thumbs[s.slug] || '', on: s.slug === sub?.slug })) : [] }}
          logos={logos} shipBy={ship ? ship.date : ''}
          labels={{ ...groupLabels, ...allLabels }} showLabel={false} stockWord={word} />
      )}
      {!empty && !onlyQuote && <p className="pk-wrap am-small kt-note">Fiyatlara KDV dahildir. {thresholdText()} ve üzeri ürünlerde kargo ücretsizdir; {thresholdText()} altındaki ürünlerde ürün başına {feeText()} kargo ücreti eklenir, ana parçaları birlikte alınan hazır setlerde eklenmez.</p>}

      {toc.length > 0 && (
        <div className="pk-wrap">
          <section className="kt-guide" id="rehber" aria-labelledby="rehber-baslik">
            <h2 id="rehber-baslik">{category.name}: seçim rehberi</h2>
            <nav className="kt-toc" aria-label="İçindekiler"><strong>İçindekiler</strong><ol>{toc.map(([h, t]) => <li key={h}><a href={h}>{t}</a></li>)}</ol></nav>
            {content.karsilastirma.length > 0 && (
              <div id="karsilastirma">
                {content.karsilastirma.map((t, i) => (
                  <div key={i} className="kt-sec" id={`tablo-${i + 1}`}>
                    <h3>{t.baslik || 'Karşılaştırma'}</h3>
                    {t.aciklama && <p>{nbspTL(t.aciklama)}</p>}
                    <StackTable head={t.sutunlar} rows={t.satirlar.map((r) => r.map(nbspTL))} caption={t.baslik} />
                    {t.not && <p className="am-small">{nbspTL(t.not)}</p>}
                  </div>
                ))}
              </div>
            )}
            {content.bloklar.map((b, i) => (
              <article key={i} className={`kt-sec ${photos[i] ? 'has-img' : ''}`} id={`bolum-${i + 1}`}>
                <h3>{b.baslik}</h3>
                {photos[i] && (
                  <figure className={photos[i].photo ? 'is-photo' : ''}>
                    {photos[i].photo
                      ? <img src={photos[i].src} width="800" height="800" alt="" loading="lazy" decoding="async" style={{ objectPosition: image.pos || undefined }} />
                      : <a href={photos[i].href}><SafeImg src={photos[i].src} alt="" width="400" height="400" widths={[240, 400, 800]} sizes="(max-width: 760px) 90vw, 320px" loading="lazy" decoding="async" /><span>{photos[i].name}</span></a>}
                  </figure>
                )}
                <div>
                  {b.paragraflar.map((t, j) => <p key={j}>{nbspTL(t)}</p>)}
                  {b.liste.length > 0 && <ul>{b.liste.map((t, j) => <li key={j}>{nbspTL(t)}</li>)}</ul>}
                </div>
              </article>
            ))}
            {picks.length > 1 && (
              <div className="kt-sec" id="urun-secmeleri">
                <h3>Alt kategorilere göre ürünler</h3>
                <ul className="kt-picks">
                  {picks.map((p) => (
                    <li key={p.id}><a href={`/urun/${p.slug}`}>
                      <SafeImg src={p.thumb} alt="" width="96" height="96" widths={[240]} sizes="96px" loading="lazy" decoding="async" />
                      <span><small>{p.sub}</small><strong>{p.name}</strong><b>{p.quote ? QUOTE_LABEL : priceText(p.price)}</b></span>
                    </a></li>
                  ))}
                </ul>
              </div>
            )}
            {content.sss.length > 0 && (
              <div className="kt-sec kt-faq" id="sorular">
                <h3>Sık sorulan sorular</h3>
                {content.sss.map((x, i) => <details key={i}><summary>{x.s}</summary><p>{nbspTL(x.c)}</p></details>)}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
