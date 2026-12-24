import SafeImg from './SafeImg.js';
import { priceText } from '@/lib/ui-money.js';
import { QUOTE_LABEL } from '@/lib/quote-only.js';

/** Ana sayfa ürün kutusu: fotoğraf, ad, kısa özellik notu, fiyat ve "İncele". as: 'li' (varsayılan). row: yan yana (fotoğraf solda). */
export default function ProductTile({ p, row = false, sizes = '(max-width: 760px) 60vw, 320px' }) {
  const url = `/urun/${p.slug}`;
  return (
    <li className={row ? 'am-tile is-row' : 'am-tile'}>
      <a className="am-tile-img" href={url} tabIndex={-1} aria-hidden="true">
        <SafeImg src={p.thumb} alt="" width="400" height="400" widths={[240, 400, 800]} sizes={row ? '110px' : sizes} loading="lazy" decoding="async" />
      </a>
      <div className="am-tile-txt">
        <h3><a href={url}>{p.name}</a></h3>
        {p.note && <p className="am-tile-note">{p.note}</p>}
        <p className={`am-tile-price ${p.quote ? 'is-quote' : ''}`}>{p.quote ? QUOTE_LABEL : <>{priceText(p.price)}{p.from && <>'den <em>başlayan</em></>}</>}</p>
        <a className="am-btn is-line" href={url} aria-label={`${p.name}, incele`}>İncele</a>
      </div>
    </li>
  );
}
