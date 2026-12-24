import SafeImg from '@/components/SafeImg.js';
import Vitrin from '@/components/Vitrin.js';
import { feeText, nbspTL, thresholdText } from '@/lib/ui-money.js';
import { groupLabels } from '@/lib/catalog.js';
import groups from '@/lib/sync/groups.js';
import subTexts from '@/data/subgroup-texts.json';
import MoreText from '@/components/MoreText.js';
import { pageHref, pageWindow, isFiltered, isMinorSub } from '@/lib/rows.js';
import { plainText } from '@/lib/seo.js';

const allLabels = Object.fromEntries(groups.map((g) => [g.slug, g.name]));
const nf = new Intl.NumberFormat('tr-TR');
const SUBS_SHOWN = 8; // ilk açılışta gösterilen alt kategori kartı; kalanı <details> içinde

function SubCard({ href, name, n, word, text, thumb }) {
  return (
    <li>
      <a href={href}>
        <span className="am-sub-img"><SafeImg src={thumb} alt="" width="240" height="240" widths={[240, 400]} sizes="(max-width: 760px) 88px, 260px" loading="lazy" decoding="async" /></span>
        <span className="am-sub-txt">
          <strong>{name}</strong>
          <small>{nf.format(n)} ürün {word}</small>
          {text && <span>{text}</span>}
        </span>
      </a>
    </li>
  );
}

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

/**
 * Kategori ya da alt kategori sayfası: başlık ve giriş, alt kategori kartları, süzgeç ve ürünler, karşılaştırma tabloları, rehber, sorular.
 * content: lib/category-content.js; image: kategori fotoğrafı (categoryPhoto) ya da null; thumbs: { altSlug: fotoğraf, '': kategorinin fotoğrafı }.
 * near: kategori boşken önerilen yakın kategoriler [{ href, name }].
 */
export default function CategoryView({ data, content, image = null, thumbs = {}, near = [] }) {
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
  // Tek uzun paragraf dar ekranda ürünleri aşağı itmesin: ilk cümlelerden sonra bölünür (kalanı katlanır, geniş ekranda açık).
  if (intro.length === 1 && intro[0].length > 320) {
    const cut = intro[0].indexOf('. ', 170) + 1;
    if (cut > 0 && cut < intro[0].length - 60) intro.splice(0, 1, intro[0].slice(0, cut), intro[0].slice(cut + 1));
  }
  const first = page === 1 && !isFiltered(filters);
  // En çok ürünü olan alt kategori önce, ekipman ve aksesuar sonda: asıl gruplar ilk bakışta görünür.
  const cards = subs.filter((s) => s.slug !== 'diger').sort((a, b) => Number(isMinorSub(a.slug)) - Number(isMinorSub(b.slug)) || b.n - a.n);
  const card = (s) => <SubCard key={s.slug} href={`${groupUrl}/${s.slug}`} name={s.name} n={s.n} word={word} text={content.altlar[s.slug]?.kisa} thumb={thumbs[s.slug]} />;
  const photo = sub ? thumbs[sub.slug] : image?.src || thumbs[''];
  // Hiç ürünü olmayan sayfa: liste ve süzgeç yerine yakın gruplara bağlantı.
  const empty = !(data.total > 0) && !isFiltered(filters);
  const others = sub ? [...cards.filter((s) => s.slug !== sub.slug).slice(0, 6).map((s) => ({ href: `${groupUrl}/${s.slug}`, name: s.name })), { href: groupUrl, name: `Bütün ${category.name} ürünleri` }] : near;
  const guide = first && !sub;
  const jumps = guide ? [content.karsilastirma.length && ['#karsilastirma', 'Karşılaştırma'], content.bloklar.length && ['#rehber', 'Seçim rehberi'], content.sss.length && ['#sorular', 'Sık sorulanlar']].filter(Boolean) : [];
  return (
    <div className="am-cat">
      <section className="am-cat-head">
        <div className="pk-wrap">
          <div className="am-cat-txt">
            <nav className="pk-crumbs" aria-label="Konum">
              <a href="/">Ana sayfa</a> / {sub ? <a href={groupUrl}>{category.name}</a> : <span aria-current="page">{category.name}</span>}
              {sub && <> / <span aria-current="page">{sub.name}</span></>}
            </nav>
            <h1>{sub ? sub.name : content.h1 || category.name}</h1>
            {!empty && <p className="am-count"><strong>{nf.format(count)}</strong> ürün {word}{page > 1 ? `, sayfa ${page}` : ''}</p>}
            {/* Giriş yalnız 1. sayfada: diğer sayfalar aynı metni tekrar etmez. */}
            {first && intro.length > 0 && <p>{nbspTL(intro[0])}</p>}
            {first && intro.length > 1 && <MoreText>{intro.slice(1).map((t, i) => <p key={i}>{nbspTL(t)}</p>)}</MoreText>}
            {jumps.length > 0 && <ul className="am-jumps">{jumps.map(([h, t]) => <li key={h}><a href={h}>{t}</a></li>)}</ul>}
          </div>
          {photo && (
            <div className={`am-cat-img ${!sub && image ? 'is-photo' : ''}`}>
              {!sub && image
                ? (
                  <picture>
                    {image.wide && <source media="(max-width: 760px)" srcSet={image.wide} />}
                    <img src={image.src} width="800" height="800" alt="" fetchPriority="high" style={{ '--odak': image.pos || undefined, '--odak-dar': image.posWide || undefined }} />
                  </picture>
                )
                : <SafeImg src={photo} alt="" width="600" height="600" widths={[400, 800]} sizes="(max-width: 760px) 40vw, 420px" />}
            </div>
          )}
        </div>
      </section>

      {first && !sub && cards.length > 1 && (
        <section className="pk-wrap am-subs" aria-labelledby="alt-baslik">
          <h2 id="alt-baslik">Alt kategoriler</h2>
          <ul>{cards.slice(0, SUBS_SHOWN).map(card)}</ul>
          {cards.length > SUBS_SHOWN && (
            <details>
              <summary>Diğer alt kategoriler ({cards.length - SUBS_SHOWN})</summary>
              <ul>{cards.slice(SUBS_SHOWN).map(card)}</ul>
            </details>
          )}
        </section>
      )}
      {!empty && (sub || !first) && subs.length > 1 && (
        <nav className="pk-wrap pk-subnav" aria-label={`${category.name} alt kategorileri`}>
          <a href={groupUrl} className={!sub ? 'is-on' : ''} aria-current={!sub ? 'page' : undefined}>Tümü <small>{nf.format(data.stock ?? 0)}</small></a>
          {subs.map((s) => (
            <a key={s.slug} href={`${groupUrl}/${s.slug}`} className={sub?.slug === s.slug ? 'is-on' : ''} aria-current={sub?.slug === s.slug ? 'page' : undefined}>{s.name} <small>{nf.format(s.n)}</small></a>
          ))}
        </nav>
      )}

      {empty && (
        <section className="pk-wrap am-empty" id="urunler">
          <h2>Bu grupta şu an ürün yok</h2>
          <p>Aradığınız ürünü bize yazın, bulabilirsek haber verelim. İsterseniz yakın gruplara bakın:</p>
          <ul>{others.map((x) => <li key={x.href}><a href={x.href}>{x.name}</a></li>)}<li><a href="/iletisim">Bize ulaşın</a></li></ul>
        </section>
      )}
      {!empty && <div id="urunler">
        <Vitrin
          rows={rows}
          total={data.total ?? rows.length}
          variants={data.variants}
          stockCount={data.stockCount ?? rows.filter((r) => r.inStock).length}
          server={{ base, filters, brands: data.brands }}
          labels={{ ...groupLabels, ...allLabels }} showGroups={false} showLabel={false} mixedLabel="Önerilen" stockWord={word} />
      </div>}
      {pages > 1 && (
        // Taranabilir sayfa bağlantıları: kategorinin tüm ürünleri sayfalar boyunca gösterilir.
        <nav className="pk-wrap pk-pager" aria-label="Sayfalar">
          {page > 1 && <a href={pageHref(base, page - 1, filters)} rel="prev">Önceki</a>}
          {pageWindow(page, pages).map((p, i) => (p === null
            ? <span key={`gap-${i}`} aria-hidden="true">…</span>
            : <a key={p} href={pageHref(base, p, filters)} className={p === page ? 'is-on' : ''} aria-current={p === page ? 'page' : undefined} aria-label={`Sayfa ${p}`}>{p}</a>))}
          {page < pages && <a href={pageHref(base, page + 1, filters)} rel="next">Sonraki</a>}
        </nav>
      )}
      {!empty && <p className="pk-wrap am-small am-ship-note">Fiyatlara KDV dahildir. {thresholdText()} ve üzeri ürünlerde kargo ücretsizdir; {thresholdText()} altındaki ürünlerde ürün başına {feeText()} kargo ücreti eklenir.</p>}

      {guide && content.karsilastirma.length > 0 && (
        <section className="am-band" id="karsilastirma">
          <div className="pk-wrap">
            {content.karsilastirma.map((t, i) => (
              <div key={i} className="am-cmp-block" id={`tablo-${i + 1}`}>
                <h2>{t.baslik || 'Karşılaştırma'}</h2>
                {t.aciklama && <p>{nbspTL(t.aciklama)}</p>}
                <StackTable head={t.sutunlar} rows={t.satirlar.map((r) => r.map(nbspTL))} caption={t.baslik} />
                {t.not && <p className="am-small">{nbspTL(t.not)}</p>}
              </div>
            ))}
          </div>
        </section>
      )}
      {guide && content.bloklar.length > 0 && (
        <section className="pk-wrap am-sec am-guide" id="rehber" aria-label="Seçim rehberi">
          {content.bloklar.map((b, i) => (
            <article key={i}>
              <h2>{b.baslik}</h2>
              {b.paragraflar.map((t, j) => <p key={j}>{nbspTL(t)}</p>)}
              {b.liste.length > 0 && <ul>{b.liste.map((t, j) => <li key={j}>{nbspTL(t)}</li>)}</ul>}
            </article>
          ))}
        </section>
      )}
      {guide && content.sss.length > 0 && (
        <section className="pk-wrap am-sec am-faq" id="sorular">
          <h2>Sık sorulan sorular</h2>
          <div>
            {content.sss.map((x, i) => (
              <details key={i}>
                <summary>{x.s}</summary>
                <p>{nbspTL(x.c)}</p>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
