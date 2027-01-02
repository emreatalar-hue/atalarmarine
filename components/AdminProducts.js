'use client';
import { useState } from 'react';
import { priceText } from '@/lib/format.js';
import { parseTl } from '@/lib/admin-rules.js';
import { MAX_ADET, PARA, PARA_ADI, panelFiyat, stokSecimi } from '@/lib/panel-fiyat.js';

const STOCK = [['', 'Kaynağa göre'], ['true', 'Stokta'], ['false', 'Tükendi'], ['adet', 'Adet gir']];
const OTOMATIK = ['marintek', 'deka'];
const yaz = (v) => (v == null ? '' : String(Number(v)).replace('.', ','));

function Row({ p, rates, kaynak }) {
  const [state, setState] = useState(p);
  const [price, setPrice] = useState(yaz(p.admin_amount ?? p.admin_price));
  const [cur, setCur] = useState(p.admin_cur || 'TRY');
  const [vat, setVat] = useState(Boolean(p.admin_vat));
  const [stock, setStock] = useState(stokSecimi(p));
  const [qty, setQty] = useState(yaz(p.admin_qty));
  const [hidden, setHidden] = useState(Boolean(p.admin_hidden));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const amount = parseTl(price);
  const site = amount > 0 ? panelFiyat({ amount, cur, vat }, rates) : null;
  const src = Number(state.source_price);
  const kayitli = state.admin_amount ?? state.admin_price;
  const dirty = (price.trim() === '' ? kayitli != null : amount !== Number(kayitli ?? NaN)) || (amount !== null && (cur !== (state.admin_cur || 'TRY') || vat !== Boolean(state.admin_vat)))
    || stock !== stokSecimi(state) || (stock === 'adet' && qty !== yaz(state.admin_qty)) || hidden !== Boolean(state.admin_hidden);

  async function save(e) {
    e.preventDefault();
    if (amount !== null && !(Number.isFinite(amount) && amount > 0)) return setMsg({ bad: true, text: 'Fiyatı rakamla yazın (ör. 12.500 ya da 12500,90) ya da kaynak fiyatı için boş bırakın.' });
    const n = stock === 'adet' ? Number(qty.trim() === '' ? NaN : qty) : null;
    if (stock === 'adet' && !(Number.isInteger(n) && n >= 0 && n <= MAX_ADET)) return setMsg({ bad: true, text: 'Stok adedini tam sayı yazın (ör. 5).' });
    if (site && src > 0 && (site < src * 0.5 || site > src * 2) && !window.confirm(`Sitede ${priceText(site)} yazacak. Kaynak fiyatı ${priceText(src)}; fark çok büyük. Kaydedilsin mi?`)) return;
    if (site && !(src > 0) && site < 1000 && !window.confirm(`Sitede ${priceText(site)} yazacak. Bu kadar düşük fiyat doğru mu?`)) return;
    setBusy(true);
    setMsg(null);
    try {
      const body = { id: state.id, amount, cur, vat, stock: stock === 'true' ? true : stock === 'false' ? false : null, qty: n, qtyPrev: state.admin_qty ?? null, hidden };
      const r = await (await fetch('/api/admin/product-update', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
      if (r.ok) {
        const s = { ...state, ...r.product };
        setState(s);
        setPrice(yaz(s.admin_amount ?? s.admin_price));
        setCur(s.admin_cur || 'TRY');
        setVat(Boolean(s.admin_vat));
        setStock(stokSecimi(s));
        setQty(yaz(s.admin_qty));
        setMsg({ text: 'Kaydedildi.' });
      } else setMsg({ bad: true, text: r.error || 'Kaydedilemedi.' });
    } catch {
      setMsg({ bad: true, text: 'Sunucuya ulaşılamadı.' });
    }
    setBusy(false);
  }

  const visible = !state.pending && (Number(state.price) > 0 || state.quote_only);
  const now = state.quote_only ? 'Fiyat teklifi' : priceText(Number(state.price));
  return (
    <li className={`pk-urun${dirty ? ' is-dirty' : ''}`}>
      <div className="pk-urun-ad">
        <p><strong>{visible ? <a href={`/urun/${encodeURIComponent(state.slug)}`} target="_blank" rel="noopener">{state.name}<span className="pk-sr"> (yeni sekmede)</span></a> : state.name}</strong></p>
        <p className="pk-meta">{state.sku} · {kaynak}{OTOMATIK.includes(state.source) ? ' (otomatik takip)' : ''}</p>
        <p className="pk-urun-st">
          <strong>{now}</strong>
          <span className={`pk-st ${state.in_stock ? 'pk-st-odeme-alindi' : 'pk-st-iptal'}`}>{state.in_stock ? 'Stokta' : 'Tükendi'}</span>
          {state.admin_hidden ? <span className="pk-st pk-st-iptal">Gizli</span> : !visible ? <span className="pk-st">Sitede görünmüyor{state.source === 'teklif' ? ' (fotoğraf bekliyor)' : ''}</span> : null}
          <span className="pk-meta">Kaynak: {src > 0 ? priceText(src) : 'fiyat yok'}, {state.source_in_stock ? 'stokta' : 'stok dışı'}</span>
        </p>
      </div>
      <form className="pk-urun-form" onSubmit={save} onChange={() => setMsg(null)} aria-label={`${state.name} fiyat ve stok`}>
        <label className="is-fiyat">Fiyat<input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Kaynaktan" maxLength={14} /></label>
        <label>Para birimi<select value={cur} onChange={(e) => setCur(e.target.value)}>{PARA.map((c) => <option key={c} value={c}>{PARA_ADI[c]}</option>)}</select></label>
        <label>KDV<select value={vat ? '1' : ''} onChange={(e) => setVat(e.target.value === '1')}><option value="">Dahil</option><option value="1">Hariç</option></select></label>
        <label>Stok<select value={stock} onChange={(e) => setStock(e.target.value)}>{STOCK.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        {stock === 'adet' && <label className="is-adet">Adet<input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} maxLength={5} /></label>}
        <label className="pk-check"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /> Sitede gizle</label>
        <button disabled={busy || !dirty}>{busy ? 'Kaydediliyor' : 'Kaydet'}</button>
        {amount > 0 && dirty && <p className="pk-meta pk-urun-site">{site ? <>Sitede <strong>{priceText(site)}</strong> yazar (KDV dahil)</> : 'Kur okunamadı; kaydederken yeniden denenir.'}</p>}
        {msg && <p className={`pk-urun-site ${msg.bad ? 'pk-error' : 'pk-note'}`} role="status">{msg.text}</p>}
      </form>
    </li>
  );
}

export default function AdminProducts({ products, rates = {}, kaynaklar = {} }) {
  if (!products.length) return <p>Bu süzgeçte ürün yok.</p>;
  return <ul className="pk-urunler">{products.map((p) => <Row key={p.id} p={p} rates={rates} kaynak={kaynaklar[p.source] || p.source} />)}</ul>;
}
