'use client';
import { useEffect, useRef, useState } from 'react';
import { nf, priceNote, priceText, feeText } from '@/lib/ui-money.js';
import SafeImg from './SafeImg.js';
import useFitPlaceholder from './useFitPlaceholder.js';
import { SEARCH_PLACEHOLDERS, CATEGORY_PLACEHOLDERS } from '@/lib/fit-text.js';
import { BANDS, pageHref, pageWindow, DEFAULT_FILTERS, CAT_PAGE, logoKey } from '@/lib/rows.js';
import { isShippingExtra } from '@/lib/shipping.js';
import { attrLabel } from '@/lib/attr-label.js';
import { COMPARE_MAX } from '@/lib/compare-rules.js';
import { CompareToggle, useCompare } from './Compare.js';
import { FavToggle } from './Favorites.js';
import { useCart } from './Cart.js';
import { showAdded } from './AddedDialog.js';
import { trackItems } from './Analytics.js';
import { gaItem } from '@/lib/analytics.js';
import { SpecIcon, SpecSprite, specIconFor } from './SpecIcon.js';
import { ratingText, ratingLabel } from '@/lib/review-rules.js';
import { QUOTE_LABEL, QUOTE_BADGE, shownCode } from '@/lib/quote-only.js';

// Kart fotoğrafı: ızgarada mobilde 2 sütun, masaüstünde ~230-330 px; varyantlar 240/400/800 (yüksek yoğunluklu ekranlar).
export const CARD_SIZES = '(max-width: 600px) 50vw, 320px';
const CARD_WIDTHS = [240, 400, 800];

/** priority: 'high' (sayfanın en büyük görseli olabilecek ilk kart: hemen ve öncelikli), 'eager' (ilk satırlar), yoksa tembel. */
// children: kartın altına eklenecek ek düğmeler (ör. favoriler sayfasında "Sepete ekle" ve fiyat bildirimi).
export function Card({ p, label, priority, children = null }) {
  const url = `/urun/${p.slug}`;
  return (
    <li className="pk-card">
      <FavToggle id={p.id} name={p.name} />
      <a className="pk-img" href={url} tabIndex={-1} aria-hidden="true">
        <SafeImg src={p.thumb} alt="" width="400" height="400" widths={CARD_WIDTHS} sizes={CARD_SIZES} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority === 'high' ? 'high' : undefined} decoding="async" />
        {/* Aynı ürünün ölçü / renk çeşitleri tek kartta (products.family). */}
        {p.opts > 1 && <span className="am-opts">{p.opts} seçenek</span>}
      </a>
      <div className="pk-body">
        <h3 className="pk-title"><a href={url}>{p.name}</a></h3>
        {(label || !(p.opts > 1)) && <div className="pk-sku">{p.opts > 1 ? label : `${label ? `${label}, kod: ` : 'Kod: '}${shownCode(p)}`}</div>}
        {p.rc > 0 && ratingText(p.ra) && (
          <p className="pk-card-rating"><span aria-hidden="true"><span className="pk-card-star">★</span> {ratingText(p.ra)} <span className="pk-card-rc">({p.rc})</span></span><span className="pk-sr">{`${ratingLabel(p.ra)} puan, ${p.rc} değerlendirme`}</span></p>
        )}
        {/* Teklif ürünü (lib/quote-only.js): fiyat ve kargo notu yok. */}
        {p.quote ? (
          <div className="pk-price pk-price-quote"><span>{QUOTE_LABEL}</span></div>
        ) : (
          <div className={`pk-price ${p.from ? 'is-from' : ''}`}><span>{priceText(p.price)}{p.from && <>'den <em>başlayan</em></>}</span> <small>{p.label ? `${p.label}, ` : ''}{priceNote(p.price, { auto: p.auto === true })}</small></div>
        )}
        <span className={`pk-stock ${p.inStock ? 'is-in' : 'is-out'}`}>{p.quote ? QUOTE_BADGE : p.inStock ? 'Stokta' : 'Stokta yok'}</span>
        {children || (
          <div className="pk-card-acts">
            <a className="pk-btn is-ghost" href={url} aria-label={`${p.name}, ${p.opts > 1 ? 'seçenekleri görün' : 'incele'}`}>{p.opts > 1 ? 'Seçenekler' : 'İncele'}</a>
            {/* Karşılaştırma fiyat ister: teklif ürününde düğme yok. */}
            {!p.quote && <CompareToggle slug={p.slug} name={p.name} />}
          </div>
        )}
      </div>
    </li>
  );
}

const Tick = () => <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="m1.5 7.5 3.5 3.5 7.5-8.5" /></svg>;
const Swap = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h15l-4-4M20 16H5l4 4" /></svg>;
const Basket = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1M9.5 20a.5.5 0 1 0 .01 0M17 20a.5.5 0 1 0 .01 0" /></svg>;

/**
 * Satırın özellik kutusu: ürünün gerçek özellikleri; ardından (yer varsa) seçenek sayısı, ürün grubu ve kod. [simge, ad, değer, sınıf]:
 * is-meta (seçenek, grup, kod) ve is-extra (beşinci özellikten sonrası) telefonda gizlenir. Gerçek özellik yoksa kutu çizilmez (rowMeta).
 */
export function rowSpecs(p, max = 12) {
  const real = (p.specs || []).map(([k, v], i) => [specIconFor(k, v), attrLabel(k), v, i > 3 ? 'is-extra' : undefined]);
  if (!real.length) return [];
  const out = p.opts > 1 ? [['paket', 'Seçenek', `${p.opts} ölçü / model`, 'is-meta'], ...real] : real;
  if (p.sub && out.length < 6) out.push(['genel', 'Ürün grubu', p.sub, 'is-meta']);
  if (!(p.opts > 1) && out.length < max) out.push(['model', 'Ürün kodu', shownCode(p), 'is-meta']);
  return out.slice(0, max);
}
/** Özelliği olmayan üründe kutu yerine tek satır: "Ürün grubu: Merdiven, kod: 4836536". */
export const rowMeta = (p) => [p.sub && `Ürün grubu: ${p.sub}`, !(p.opts > 1) && `${p.sub ? 'kod' : 'Kod'}: ${shownCode(p)}`].filter(Boolean).join(', ');

function CompareAdd({ slug, name }) {
  const { list, toggle } = useCompare();
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return undefined;
    const t = setTimeout(() => setFull(false), 3000);
    return () => clearTimeout(t);
  }, [full]);
  const on = list.includes(slug);
  return (
    <button type="button" className={`kt-btn is-cmp ${on ? 'is-on' : ''} ${full ? 'is-full' : ''}`} aria-label={`${on ? 'Karşılaştırmadan çıkar' : 'Karşılaştırmaya ekle'}: ${name}`} onClick={() => setFull(!toggle(slug))}>
      {on ? <Tick /> : <Swap />}<span role={full ? 'status' : undefined}>{full ? `En fazla ${COMPARE_MAX} ürün` : on ? 'Karşılaştırmada' : 'Karşılaştırmaya ekle'}</span>
    </button>
  );
}

/** Liste satırı: solda fotoğraf, ortada marka, ad ve simgeli özellikler, sağda stok, kargo, fiyat ve düğmeler. */
function Row({ p, priority, shipBy, logos, label }) {
  const { add } = useCart();
  const url = `/urun/${p.slug}`;
  const key = logoKey(p.brand);
  const specs = rowSpecs(p);
  const many = p.opts > 1;
  const buy = () => {
    add(p.sku, 1);
    showAdded({ name: p.name, thumb: p.thumb || '', price: p.price, label: p.label || '', note: priceNote(p.price, { auto: p.auto === true }), qty: 1 });
    trackItems('add_to_cart', [gaItem({ sku: p.sku, name: p.name, price: p.price, brand: p.brand, category: label, qty: 1 })]);
  };
  return (
    <li className="kt-row">
      <div className="kt-row-img">
        <FavToggle id={p.id} name={p.name} />
        <a href={url} tabIndex={-1} aria-hidden="true">
          <SafeImg src={p.thumb} alt="" width="400" height="400" widths={CARD_WIDTHS} sizes="(max-width: 760px) 44vw, 260px" loading={priority ? 'eager' : 'lazy'} fetchPriority={priority === 'high' ? 'high' : undefined} decoding="async" />
        </a>
        {many && <span className="am-opts">{p.opts} seçenek</span>}
      </div>
      <div className="kt-row-head">
        <p className="kt-row-brand">
          {logos.includes(key) ? <img src={`/ana/marka/${key}.webp`} width="110" height="50" alt={p.brand} loading="lazy" decoding="async" /> : p.brand ? <strong>{p.brand}</strong> : null}
          {label && <small>{label}</small>}
          {p.rc > 0 && ratingText(p.ra) && <span className="kt-row-rate"><span aria-hidden="true"><b>★</b> {ratingText(p.ra)} ({p.rc})</span><span className="pk-sr">{`${ratingLabel(p.ra)} puan, ${p.rc} değerlendirme`}</span></span>}
        </p>
        <h3><a href={url}>{p.name}</a></h3>
        {p.note && <p className="kt-row-note">{p.note}</p>}
        {!specs.length && <p className="kt-row-meta">{rowMeta(p)}</p>}
      </div>
      {specs.length > 0 && (
        <dl className="kt-specs">
          {specs.map(([ico, k, v, cls], i) => <div key={i} className={cls}><SpecIcon name={ico} sprite /><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
      <div className="kt-row-stock">
        <p className={p.inStock || p.quote ? 'is-in' : 'is-out'}>{(p.inStock || p.quote) && <Tick />}{p.quote ? QUOTE_BADGE : p.inStock ? 'Stokta' : 'Stokta yok'}</p>
        {!p.quote && p.inStock && <p className={isShippingExtra(p.price) ? 'is-fee' : 'is-in'}>{isShippingExtra(p.price) ? `Kargo ${feeText()}` : <><Tick />Kargo ücretsiz</>}</p>}
        {!p.quote && p.inStock && (p.confirm ? <small>Teslim tarihini siparişte teyit ediyoruz</small> : shipBy && <small>Bugün öderseniz en geç <b>{shipBy}</b> kargoda</small>)}
      </div>
      <div className="kt-row-price">
        {p.quote ? <strong className="is-quote">{QUOTE_LABEL}</strong> : <><strong>{priceText(p.price)}</strong><span>{p.from ? 'en düşük fiyat, ' : ''}{p.label ? `${p.label}, ` : ''}KDV dahil</span></>}
      </div>
      <div className="kt-row-acts">
        {p.quote ? <a className="kt-btn is-buy" href={`${url}#teklif`} aria-label={`Fiyat teklifi al: ${p.name}`}>Fiyat teklifi al</a>
          : many ? <a className="kt-btn is-buy" href={url} aria-label={`Seçenekleri gör: ${p.name}`}>Seçenekleri gör</a>
            : p.inStock ? <button type="button" className="kt-btn is-buy" onClick={buy} aria-label={`Sepete ekle: ${p.name}`}><Basket />Sepete ekle</button>
              : <a className="kt-btn is-buy" href={url} aria-label={`Ürünü incele: ${p.name}`}>Ürünü incele</a>}
        {/* Karşılaştırma fiyat ister: teklif ürününde düğme yok. */}
        {p.quote ? <a className="kt-btn is-more" href={url} aria-label={`Ürünü incele: ${p.name}`}>Ürünü incele</a> : <CompareAdd slug={p.slug} name={p.name} />}
      </div>
    </li>
  );
}

const SHOWN = 10; // süzgeç kutusunda ilk görünen seçenek; kalanı <details> içinde
function Checks({ name, options, onPick }) {
  const row = (o) => (
    <label key={o.value} className="kt-check">
      <input type="checkbox" name={name} value={o.value} defaultChecked={o.on} onChange={onPick} />
      <span>{o.label}{o.n != null && <small> ({nf(o.n)})</small>}</span>
    </label>
  );
  // Seçili olanlar katlanmış bölümde kalmasın.
  const cut = options.length > SHOWN + 2 ? SHOWN : options.length;
  const rest = options.slice(cut);
  return (
    <>
      {options.slice(0, cut).map(row)}
      {rest.length > 0 && <details className="kt-more" open={rest.some((o) => o.on) || undefined}><summary>{rest.length} seçenek daha</summary>{rest.map(row)}</details>}
    </>
  );
}
function Box({ title, children }) {
  return <fieldset className="kt-box"><legend>{title}</legend>{children}</fieldset>;
}

/**
 * Kategori ve arama listesi: solda süzgeç kutuları, sağda seçili süzgeçler, sıralama, görünüm ve ürünler. Süzme ve sıralama sunucudadır:
 * araçlar adres parametresiyle çalışır (?fiyat=&marka=&stok=&ozellik=&sirala=&gorunum=&q=); betik kapalıyken form düğmesi ve bağlantılar yeter.
 * server: { base, filters, brands, facets, subs: [{ href, name, n, thumb, on }], page, pages }. logos: logosu olan marka anahtarları.
 */
export default function Vitrin({ rows: firstRows, total = null, variants = 0, labels, mixedLabel = 'Önerilen', stockCount = null, server, eager = 2, stockWord = 'stokta', showLabel = true, shipBy = '', logos = [] }) {
  const sf = { ...DEFAULT_FILTERS, ...(server.filters || {}) };
  // Listede fiyatlı ürün yoksa (yalnız teklifle satılan motorlar) fiyat aralığı ve fiyat sıralaması gösterilmez.
  const noPrice = sf.fiyat === DEFAULT_FILTERS.fiyat && firstRows.length > 0 && firstRows.every((p) => !(p.price > 0));
  const count = total ?? firstRows.length;
  const grid = sf.gorunum === 'izgara';
  const to = (patch, page = 1) => `${pageHref(server.base, page, { ...sf, ...patch })}#urunler`;
  const [open, setOpen] = useState(''); // dar ekran: 'suz' | 'sirala' | ''
  const form = useRef(null);
  const searchRef = useRef(null);
  const ph = useFitPlaceholder(searchRef, server.searchPlaceholder ? SEARCH_PLACEHOLDERS : CATEGORY_PLACEHOLDERS);
  const narrow = () => window.matchMedia('(max-width: 999px)').matches;

  // Süzgeç penceresi (dar ekran): odak içeride kalır, Esc kapatır, arkadaki sayfa kaymaz.
  useEffect(() => {
    if (open !== 'suz') return undefined;
    const box = form.current;
    const last = document.activeElement;
    document.documentElement.classList.add('pk-noscroll');
    box?.querySelector('.kt-close')?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen('');
      if (e.key !== 'Tab' || !box) return;
      const f = [...box.querySelectorAll('a[href], button, input:not([type=hidden]), summary')].filter((x) => x.offsetParent);
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? f[f.length - 1] : f[0]).focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('pk-noscroll');
      last?.focus?.();
    };
  }, [open]);
  // Betik açıkken adres kısa kalır (varsayılan değerler yazılmaz); geniş ekranda seçim hemen, dar ekranda "Uygula" ile gider.
  const submit = (e) => {
    e.preventDefault();
    const d = new FormData(form.current);
    const list = (k) => d.getAll(k).map(String).filter(Boolean);
    window.location.assign(to({ q: String(d.get('q') || '').trim(), fiyat: String(d.get('fiyat') || '0-0'), marka: server.brands ? list('marka') : sf.marka, stok: d.get('stok') === '1' || undefined, ozellik: list('ozellik') }));
  };
  const onPick = () => { if (!narrow()) form.current?.requestSubmit(); };
  const toggle = (what) => (e) => { e.preventDefault(); setOpen((v) => (v === what ? '' : what)); };

  const facets = server.facets || [];
  const chips = [
    sf.q && server.stickyQuery !== true && [`"${sf.q}"`, { q: '' }],
    sf.fiyat !== '0-0' && [BANDS.find(([v]) => v === sf.fiyat)?.[1], { fiyat: '0-0' }],
    sf.stok && [`Yalnız ${stockWord} olanlar`, { stok: undefined }],
    ...(sf.marka || []).map((m) => [server.brands?.find((b) => b.key === m)?.name || m, { marka: sf.marka.filter((x) => x !== m) }]),
    ...facets.flatMap((f) => f.options.filter((o) => o.on).map((o) => [`${attrLabel(f.name)}: ${o.label}`, { ozellik: sf.ozellik.filter((x) => x !== `${f.key}:${o.id}`) }])),
  ].filter(Boolean);
  const cleared = { q: server.stickyQuery ? sf.q : '', fiyat: '0-0', stok: undefined, marka: [], ozellik: [] };
  const sorts = [['rec', mixedLabel], ...(noPrice ? [] : [['asc', 'Fiyat artan'], ['desc', 'Fiyat azalan']]), ['az', 'Ada göre']];
  const subs = server.subs || [];
  const subTile = (s) => (
    <li key={s.href}><a href={s.href} className={s.on ? 'is-on' : ''} aria-current={s.on ? 'page' : undefined}>
      <SafeImg src={s.thumb} alt="" width="72" height="72" widths={[240]} sizes="72px" loading="lazy" decoding="async" /><span>{s.name.replace(/\//g, '/\u200b')}</span><small aria-label={`${s.n} ürün`}>{nf(s.n)}</small>
    </a></li>
  );
  const { page = 1, pages = 1 } = server;
  const view = (
    <span className="kt-view">Görünüm
      <a href={to({ gorunum: undefined }, page)} className={grid ? '' : 'is-on'} aria-current={grid ? undefined : 'true'} aria-label="Liste görünümü"><svg width="24" height="20" viewBox="0 0 24 20" fill="currentColor" aria-hidden="true"><path d="M0 1h5v4H0zM7 1h17v4H7zM0 8h5v4H0zM7 8h17v4H7zM0 15h5v4H0zM7 15h17v4H7z" /></svg></a>
      <a href={to({ gorunum: 'izgara' }, page)} className={grid ? 'is-on' : ''} aria-current={grid ? 'true' : undefined} aria-label="Izgara görünümü"><svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M0 0h9v9H0zM11 0h9v9h-9zM0 11h9v9H0zM11 11h9v9h-9z" /></svg></a>
    </span>
  );
  return (
    <section className="kt-list pk-wrap" id="urunler" aria-label="Ürünler">
      {/* Ürün adları h3: alt kategori bölümü olmayan listede de h1 ile h3 arasında düzey atlanmaz. */}
      <h2 className="pk-sr">Ürünler</h2>
      {!grid && <SpecSprite names={firstRows.flatMap((p) => rowSpecs(p).map((x) => x[0]))} />}
      <div className="kt-bar">
        <a href="#suzgec" role="button" aria-expanded={open === 'suz'} aria-controls="suzgec" onClick={toggle('suz')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M3 6h9M18 6h3M3 12h3M12 12h9M3 18h9M18 18h3" /><circle cx="15" cy="6" r="2.3" /><circle cx="9" cy="12" r="2.3" /><circle cx="15" cy="18" r="2.3" /></svg>
          Süzgeç{chips.length > 0 && <b>{chips.length}</b>}
        </a>
        <a href="#sirala" role="button" aria-expanded={open === 'sirala'} aria-controls="sirala" onClick={toggle('sirala')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5" /></svg>
          Sırala
        </a>
      </div>

      <form id="suzgec" ref={form} className={`kt-side ${open === 'suz' ? 'is-open' : ''}`} method="get" action={`${server.base}#urunler`} role={open === 'suz' ? 'dialog' : 'search'} aria-modal={open === 'suz' ? 'true' : undefined} aria-label="Süzgeç" onSubmit={submit}>
        <div className="kt-side-head"><strong>Süzgeç</strong><a className="kt-close" href="#urunler" role="button" aria-label="Süzgeci kapat" onClick={toggle('suz')}><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="m3 3 14 14M17 3 3 17" /></svg></a></div>
        <div className="kt-side-in">
          <div className="kt-box kt-find">
            <label htmlFor="kt-q">{server.searchLabel || 'Bu kategoride ara'}</label>
            <div><input id="kt-q" ref={searchRef} type="search" name="q" defaultValue={sf.q} maxLength={server.qMax || 60} placeholder={ph} /><button type="submit" aria-label="Ara"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg></button></div>
          </div>
          {subs.length > 1 && (
            <div className="kt-box">
              <strong className="kt-box-t">{server.subsTitle || 'Alt kategori'}</strong>
              <ul className="kt-tiles">{subs.slice(0, 9).map(subTile)}</ul>
              {subs.length > 9 && <details className="kt-more"><summary>{subs.length - 9} alt kategori daha</summary><ul className="kt-tiles">{subs.slice(9).map(subTile)}</ul></details>}
            </div>
          )}
          {!noPrice && (
            <Box title="Fiyat">
              {BANDS.map(([v, t]) => <label key={v} className="kt-check is-radio"><input type="radio" name="fiyat" value={v} defaultChecked={sf.fiyat === v} onChange={onPick} /><span>{t}</span></label>)}
            </Box>
          )}
          {server.brands?.length > 0 && <Box title="Marka"><Checks name="marka" onPick={onPick} options={server.brands.map((b) => ({ value: b.key, label: b.name, n: b.n, on: b.on }))} /></Box>}
          {server.stockToggle !== false && (stockCount > 0 || sf.stok) && (
            <Box title="Stok durumu"><Checks name="stok" onPick={onPick} options={[{ value: '1', label: stockWord === 'satışta' ? 'Satışta' : 'Stokta', n: stockCount, on: Boolean(sf.stok) }]} /></Box>
          )}
          {facets.map((f) => <Box key={f.key} title={attrLabel(f.name)}><Checks name="ozellik" onPick={onPick} options={f.options.map((o) => ({ value: `${f.key}:${o.id}`, label: o.label, n: o.n, on: o.on }))} /></Box>)}
          {sf.sirala !== 'rec' && <input type="hidden" name="sirala" value={sf.sirala} />}
          {sf.grup && <input type="hidden" name="grup" value={sf.grup} />}
          {grid && <input type="hidden" name="gorunum" value="izgara" />}
          <noscript><button type="submit" className="kt-btn is-buy">Süzgeci uygula</button></noscript>
        </div>
        <div className="kt-side-foot">{chips.length > 0 && <a className="kt-btn is-line" href={to(cleared)}>Temizle</a>}<button type="submit" className="kt-btn is-buy">Uygula</button></div>
      </form>

      <div className="kt-main">
        <div className="kt-picked">
          {chips.length ? <ul aria-label="Seçili süzgeçler">{chips.map(([t, patch]) => <li key={t}><a href={to(patch)} aria-label={`Süzgeci kaldır: ${t}`}>{t}<span aria-hidden="true">×</span></a></li>)}</ul> : <span>Seçili süzgeç yok</span>}
          {chips.length > 0 && <a className="kt-clear" href={to(cleared)}>Temizle</a>}
        </div>
        <div className="kt-head">
          <p><strong>{nf(count)}</strong> ürün bulundu{(stockCount != null || variants > count) && <small>{[stockCount != null && `${nf(stockCount)} ürün ${stockWord}`, variants > count && `${nf(variants)} ölçü ve seçenek`].filter(Boolean).join(', ')}</small>}</p>
          <nav id="sirala" className={`kt-sort ${open === 'sirala' ? 'is-open' : ''}`} aria-label="Sıralama"><span>Sırala</span>{sorts.map(([v, t]) => <a key={v} href={to({ sirala: v })} className={sf.sirala === v ? 'is-on' : ''} aria-current={sf.sirala === v ? 'true' : undefined}>{t}</a>)}</nav>
          {view}
        </div>
        {firstRows.length > 0 && (grid
          ? <ul className="pk-grid kt-grid">{firstRows.map((p, i) => <Card key={p.id} p={p} label={showLabel ? labels[p.group] || '' : ''} priority={i < eager ? (i === 0 ? 'high' : 'eager') : undefined} />)}</ul>
          : <ul className="kt-rows">{firstRows.map((p, i) => <Row key={p.id} p={p} shipBy={shipBy} logos={logos} label={showLabel ? labels[p.group] || '' : ''} priority={i < eager ? (i === 0 ? 'high' : 'eager') : undefined} />)}</ul>)}
        {!firstRows.length && <div className="kt-none"><p>Bu süzgeçlerle ürün bulunamadı.</p><a className="kt-btn is-buy" href={to(cleared)}>Süzgeçleri temizle</a></div>}
        {firstRows.length > 0 && (
          <div className="kt-foot">
            {pages > 1 && (
              // Taranabilir sayfa bağlantıları: bütün ürünler sayfalar boyunca gösterilir.
              <nav className="pk-pager" aria-label="Sayfalar">
                {page > 1 && <a href={pageHref(server.base, page - 1, sf)} rel="prev" aria-label="Önceki sayfa">‹</a>}
                {pageWindow(page, pages).map((n, i) => (n === null
                  ? <span key={`gap-${i}`} aria-hidden="true">…</span>
                  : <a key={n} href={pageHref(server.base, n, sf)} className={n === page ? 'is-on' : ''} aria-current={n === page ? 'page' : undefined} aria-label={`Sayfa ${n}`}>{n}</a>))}
                {page < pages && <a href={pageHref(server.base, page + 1, sf)} rel="next" aria-label="Sonraki sayfa">›</a>}
              </nav>
            )}
            <span>{nf((page - 1) * CAT_PAGE + 1)}–{nf((page - 1) * CAT_PAGE + firstRows.length)} / {nf(count)} ürün</span>
            {view}
          </div>
        )}
      </div>
    </section>
  );
}
