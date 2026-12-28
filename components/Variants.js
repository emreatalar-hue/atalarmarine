import { attrLabel } from '@/lib/attr-label.js';
import { priceText } from '@/lib/ui-money.js';
import { variantTable } from '@/lib/variants.js';
import SafeImg from './SafeImg.js';

const SHOWN = 10; // tabloda ilk açılışta görünen çeşit; kalanı <details> içinde

/** Satın alma alanının üstü: aynı ürünün diğer ölçü / renkleri düğme olarak (azsa) ya da tabloya bağlantı. */
export function VariantPick({ opts }) {
  const { rows, chips, title } = opts;
  if (!chips) return <p className="am-vpick-more"><a className="am-btn is-line" href="#secenekler">{rows.length} ölçü ve seçeneği görün</a></p>;
  return (
    <nav className="am-vpick" aria-label={`${title} seçenekleri`}>
      <p>{title}</p>
      <ul>
        {rows.map((r) => (
          <li key={r.slug}>
            <a href={`/urun/${r.slug}`} className={`${r.on ? 'is-on' : ''} ${r.inStock ? '' : 'is-none'}`} aria-current={r.on ? 'true' : undefined}>{r.label}{!r.inStock && <span className="pk-sr"> (stokta yok)</span>}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// Kısa değerde sayı ile birim ayrı satıra düşmez ("25 mm").
const unit = (v) => (v.length <= 12 ? v.replace(/(\d) (?=\S+$)/, '$1\u00a0') : v);

function Table({ keys, rows, photos }) {
  return (
    <table className="am-var">
      <caption className="pk-sr">Aynı ürünün diğer ölçü ve seçenekleri</caption>
      <thead><tr>{photos && <th scope="col"><span className="pk-sr">Fotoğraf</span></th>}{keys.map((k) => <th key={k} scope="col">{attrLabel(k)}</th>)}<th scope="col">Ürün kodu</th><th scope="col">Fiyat</th><th scope="col">Stok</th><th scope="col"><span className="pk-sr">Bağlantı</span></th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.slug} className={r.on ? 'is-on' : ''}>
            {photos && <td className="ur-cesit-f">{r.thumb && <SafeImg src={r.thumb} alt="" width="48" height="48" widths={[240]} sizes="48px" loading="lazy" decoding="async" />}</td>}
            {r.ad ? <td className="am-var-a" colSpan={keys.length} data-l="Ürün">{r.ad}</td> : r.cells.map((c, i) => <td key={keys[i]} className={`am-var-a${c ? '' : ' is-bos'}`} data-l={attrLabel(keys[i])}>{c ? unit(c) : 'Belirtilmemiş'}</td>)}
            <td className="am-var-a" data-l="Kod">{r.code}</td>
            <td className="am-var-f">{r.price > 0 ? priceText(r.price) : 'Bize sorun'}</td>
            <td className="am-var-s"><span className={`pk-stock ${r.inStock ? 'is-in' : 'is-out'}`}>{r.inStock ? 'Stokta' : 'Stokta yok'}</span></td>
            <td className="am-var-l">{r.on ? <strong>Bu ürün</strong> : <a href={`/urun/${r.slug}`} aria-label={`${r.ad || r.cells.filter(Boolean).join(', ') || r.code}, seç`}>Seç</a>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** "Diğer ölçü ve seçenekler": çeşitlerin özellikleri, fiyatı, stoğu ve bağlantısı. */
export function VariantTable({ opts }) {
  const { keys, rows, photos } = variantTable(opts, SHOWN);
  const rest = rows.slice(SHOWN);
  return (
    <section className="ur-bolge" id="secenekler" aria-labelledby="secenek-baslik">
      <h2 id="secenek-baslik">Diğer ölçü ve seçenekler</h2>
      <div className="ur-kutu ur-cesit">
        <Table keys={keys} rows={rows.slice(0, SHOWN)} photos={photos} />
        {rest.length > 0 && (
          <details className="am-var-more ur-ac" open={rest.some((r) => r.on) || undefined}>
            <summary className="am-btn is-line">Diğer {rest.length} seçenek</summary>
            <Table keys={keys} rows={rest} photos={photos} />
          </details>
        )}
      </div>
    </section>
  );
}
