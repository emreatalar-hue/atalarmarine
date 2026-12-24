'use client';
import { useState } from 'react';

// Rota bölümü: İzmir kıyılarının krokisi (public/ana/harita.svg) ve üzerinde dört rota. Rota seçilince mesafe, süre ve o yol için bakılacak
// kategoriler değişir. Mesafeler krokiden yaklaşıktır; seyir için kullanılmayacağı sayfada yazar.
const ROUTES = [
  { ad: 'Urla iskelesinden Foça’ya', mil: 17, d: 'M952 543L956 475L935 400L928 340L880 275L878 238', not: 'Körfezi güneyden kuzeye geçen bir yol. Uzunada askerî bölgedir, yanaşmayın.', kit: ['deniz-motoru', 'tekne-guvenlik', 'tekne-elektronik', 'tekne-balikcilik', 'sisme-bot'] },
  { ad: 'Çeşme’den Ildır’a', mil: 14, d: 'M511 603L490 582L500 530L570 508L640 512L664 538', not: 'Adaların arasından kısa bir yol. Yüzme molası için demir gerekir.', kit: ['sisme-bot', 'su-alti-scooter', 'tekne-demirleme-rihtim', 'tekne-su-sporu', 'deniz-motoru'] },
  { ad: 'Alaçatı’dan Sığacık’a', mil: 28, d: 'M592 690L602 785L700 890L790 905L870 840L925 768', not: 'Açık denize bakan güney kıyısı. Rüzgâra göre çıkış saatinizi seçin.', kit: ['tekne-navigasyon', 'tekne-guvenlik', 'tekne-elektronik', 'deniz-motoru', 'sisme-bot'] },
  { ad: 'Sığacık’tan Kuşadası’na', mil: 32, d: 'M925 768L915 830L975 930L1040 985L1200 1040L1352 1120', not: 'Seçenekler içinde en uzunu. Dönüş geceye kalabilir, seyir fenerlerinizi çıkmadan deneyin.', kit: ['tekne-elektrik', 'tekne-guvenlik', 'tekne-sintine', 'tekne-kabin', 'deniz-motoru'] },
];
const TOWNS = [['İzmir', 1253, 498, 14, 10], ['Foça', 916, 217, 18, -6], ['Karaburun', 702, 249, -16, -6, 1], ['Mordoğan', 800, 391, -16, 10, 1], ['Urla', 929, 600, 0, 44, 2], ['Çeşme', 524, 608, -8, 44, 1], ['Ildır', 671, 540, 18, 10], ['Alaçatı', 582, 654, 16, 0], ['Sığacık', 947, 754, 18, 0], ['Kuşadası', 1369, 1133, -26, 40, 1]];
const time = (h) => {
  const m = Math.round((h * 60) / 5) * 5;
  return [Math.floor(m / 60) ? `${Math.floor(m / 60)} sa` : '', m % 60 ? `${m % 60} dk` : ''].filter(Boolean).join(' ');
};

/** names: { slug: ad } stokta ürünü olan kategoriler (yalnız bunlara bağlantı verilir). */
export default function RouteMap({ names }) {
  const [on, setOn] = useState(0);
  const r = ROUTES[on];
  const kit = r.kit.filter((s) => names[s]).slice(0, 4);
  return (
    <div className="am-route">
      <div className="am-route-map">
        <svg viewBox="350 130 1090 1090" role="img" aria-label="İzmir kıyılarının krokisi üzerinde dört tekne rotası">
          <image href="/ana/harita.svg" x="90" y="130" width="1350" height="1090" />
          {ROUTES.map((x, i) => <path key={x.ad} d={x.d} className={i === on ? 'is-on' : ''} />)}
          {TOWNS.map(([ad, x, y, dx, dy, a]) => (
            <g key={ad}>
              <circle cx={x} cy={y} r="8" />
              <text x={x + dx} y={y + dy} textAnchor={a === 1 ? 'end' : a === 2 ? 'middle' : 'start'}>{ad}</text>
            </g>
          ))}
        </svg>
      </div>
      <div className="am-route-txt">
        <h2>Rotanızı seçin</h2>
        <div className="am-route-list" role="group" aria-label="Rotalar">
          {ROUTES.map((x, i) => (
            <button key={x.ad} type="button" aria-pressed={i === on} onClick={() => setOn(i)}><span>{x.ad}</span> <b>{x.mil} mil</b></button>
          ))}
        </div>
        <div aria-live="polite">
          <dl className="am-route-facts">
            <div><dt>Mesafe</dt><dd>{r.mil} mil</dd></div>
            <div><dt>5 knotla</dt><dd>{time(r.mil / 5)}</dd></div>
            <div><dt>20 knotla</dt><dd>{time(r.mil / 20)}</dd></div>
          </dl>
          <p>{r.not}</p>
          {kit.length > 0 && (
            <>
              <h3>Bu yol için bakın</h3>
              <ul className="am-route-kit">{kit.map((s) => <li key={s}><a href={`/kategori/${s}`}>{names[s]}</a></li>)}</ul>
            </>
          )}
        </div>
        <p className="am-small">Kroki seyir için kullanılmaz. Mesafeler yaklaşıktır; yola çıkmadan güncel haritaya ve hava raporuna bakın.</p>
      </div>
    </div>
  );
}
