'use client';
import { useState } from 'react';
import { useCart } from './Cart.js';
import SafeImg from './SafeImg.js';
import { trackItems } from './Analytics.js';
import { gaItem } from '@/lib/analytics.js';
import { priceText } from '@/lib/ui-money.js';
import { birimLabel, clampQty } from '@/lib/unit.js';
import { setToplam } from '@/lib/setler.js';
import { AGIR_ZINCIR_NOTU, ZINCIR_KG_SINIR } from '@/lib/zincir.js';

/** Setin parçaları: seçim kutusu, adet, güncel toplam ve tek tuşla sepete ekleme. */
export default function SetSepet({ set }) {
  const { add } = useCart();
  const [sec, setSec] = useState(() => set.parcalar.map((p) => ({ on: true, raw: String(p.adet) })));
  const [done, setDone] = useState(0);
  const put = (i, v) => { setDone(0); setSec((s) => s.map((x, k) => (k === i ? { ...x, ...v } : x))); };
  const satir = set.parcalar.map((p, i) => ({ ...p, on: sec[i].on, adet: clampQty(sec[i].raw, p.urun.max) }));
  const secili = satir.filter((s) => s.on);
  const tam = satir.every((s) => s.on || !s.ana);
  const t = setToplam(secili, tam);
  const tekFark = setToplam(secili).kargo - setToplam(secili, true).kargo;
  const agir = t.kg > ZINCIR_KG_SINIR;
  return (
    <div className="st-govde">
      <ul className="st-liste">
        {satir.map((p, i) => (
          <li key={p.urun.sku} className={p.on ? '' : 'is-off'}>
            <label className="st-sec"><input type="checkbox" checked={p.on} onChange={(e) => put(i, { on: e.target.checked })} /><span className="pk-sr">{p.ad} sete dahil</span></label>
            <a className="st-foto" href={`/urun/${p.urun.slug}`} tabIndex={-1} aria-hidden="true"><SafeImg src={p.urun.thumb} alt="" width="160" height="160" widths={[240]} sizes="110px" /></a>
            <div className="st-bilgi">
              <h3>{p.ad}{p.ana && <small>Ana parça</small>}</h3>
              <a href={`/urun/${p.urun.slug}`}>{p.urun.name}</a>
              <p>{p.neden}</p>
            </div>
            <div className="st-tutar">
              <label><span className="pk-sr">{p.ad}, {p.urun.birim ? 'metre' : 'adet'}</span><input type="number" inputMode="numeric" min="1" max={p.urun.max} value={sec[i].raw} disabled={!p.on} onChange={(e) => put(i, { raw: e.target.value })} onBlur={() => put(i, { raw: String(p.adet) })} /><span aria-hidden="true">{p.urun.birim || 'adet'}</span></label>
              <strong>{priceText(p.urun.price * p.adet)}</strong>
              {(p.adet > 1 || p.urun.birim) && <small>{p.urun.birim ? birimLabel(p.urun.birim) : 'Adedi'} {priceText(p.urun.price)}</small>}
            </div>
          </li>
        ))}
      </ul>
      <div className="st-ozet">
        <h2>Setin tutarı</h2>
        <dl>
          <div><dt>{secili.length} ürün, KDV dahil</dt><dd>{priceText(t.ara)}</dd></div>
          <div><dt>Kargo</dt><dd>{!secili.length ? '-' : agir ? 'Teklif alın' : t.kargo > 0 ? priceText(t.kargo) : 'Ücretsiz'}</dd></div>
          <div className="is-top"><dt>{agir ? 'Toplam, kargo hariç' : 'Toplam'}</dt><dd>{priceText(t.ara + (agir ? 0 : t.kargo))}</dd></div>
        </dl>
        {agir && <p className="st-agir">{AGIR_ZINCIR_NOTU}</p>}
        <button type="button" className="pk-btn" disabled={!secili.length} onClick={() => {
          for (const s of secili) add(s.urun.sku, s.adet, s.urun.max);
          trackItems('add_to_cart', secili.map((s) => gaItem({ sku: s.urun.sku, name: s.urun.name, price: s.urun.price, qty: s.adet })));
          setDone(secili.length);
        }}>Seti sepete ekle</button>
        {!agir && secili.length > 0 && tekFark > 0 && <p className="st-not">{tam ? `Sete tek kargo ücreti: ürünleri ayrı almaya göre ${priceText(tekFark)} daha az kargo ödersiniz.` : `Ana parçaların hepsini seçerseniz sete tek kargo ücreti uygulanır, ${priceText(tekFark)} daha az ödersiniz.`}</p>}
        <p role="status" className="st-oldu">{done > 0 && <>{done} ürün sepetinize eklendi. <a href="/sepet">Sepete git</a></>}</p>
        <p className="st-not">İstemediğiniz parçanın işaretini kaldırın. Sepette tek tek değiştirebilirsiniz.</p>
      </div>
    </div>
  );
}
