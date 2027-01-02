'use client';
import { useEffect, useState } from 'react';
import { GOVDE, ISINIM, aku, gunesPaneli, kablo, sayi, usturmaca, uygunlar, zehirliBoya, zincirBoyu } from '@/lib/arac-hesap.js';
import { priceText } from '@/lib/ui-money.js';
import { birimLabel } from '@/lib/unit.js';
import { AGIR_ZINCIR_NOTU } from '@/lib/zincir.js';
import SafeImg from './SafeImg.js';
import { useTeknem } from './Teknem.js';

const y = (n, d = 0) => n.toLocaleString('tr-TR', { maximumFractionDigits: d });

/** Kayıtlı tekne (components/Teknem.js) varsa kutuları bir kez doldurur; üstte hangi bilgilerin kullanıldığı yazar. doldur(tekne) → kullanılan alan sayısı. */
function Kayitli({ doldur, eksik }) {
  const { tekne, ready } = useTeknem();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (ready && tekne) setN(doldur(tekne));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  if (!ready) return null;
  return <p className="ar-kayitli">{tekne && n > 0 ? <>{eksik?.(tekne) || <>{tekne.ad ? `${tekne.ad} için kayıtlı ölçülerle` : 'Teknenizin kayıtlı ölçüleriyle'} dolduruldu. </>}<a href="/teknem">{eksik?.(tekne) ? 'Teknem’e ekleyin' : 'Değiştirin'}</a></> : !tekne ? <>Ölçüleri her seferinde yazmayın: <a href="/teknem">teknenizi kaydedin</a></> : <><a href="/teknem">Teknem sayfasından</a> eksik ölçüleri ekleyebilirsiniz.</>}</p>;
}
/** [değer, kutuyu dolduran işlev] çiftlerinden dolu olanları yazar. */
const yaz = (...c) => c.filter(([v, set]) => v && (set(String(v).replace('.', ',')), true)).length;

/** Sayı kutusu: değer metin olarak tutulur; hata altında yazar. */
function Sayi({ ad, birim, v, set, min, max, yardim }) {
  const bad = v.trim() !== '' && sayi(v, min, max) === null;
  const id = `ar-${ad.replace(/\W/g, '')}`;
  return (
    <label className="ar-alan">
      <span>{ad}</span>
      <span className="ar-kutu"><input inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} maxLength={7} aria-invalid={bad || undefined} aria-describedby={bad || yardim ? id : undefined} /><span aria-hidden="true">{birim}</span></span>
      {(bad || yardim) && <small id={id} className={bad ? 'is-bad' : ''}>{bad ? `${y(min, 2)} ile ${y(max, 2)} arasında yazın.` : yardim}</small>}
    </label>
  );
}
const Secim = ({ ad, v, set, liste, yardim }) => <label className="ar-alan"><span>{ad}</span><select value={v} onChange={(e) => set(e.target.value)}>{liste.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>{yardim && <small>{yardim}</small>}</label>;
const Onay = ({ ad, v, set }) => <label className="ar-onay"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} /> <span>{ad}</span></label>;

function Sonuc({ ana, satirlar = [], not }) {
  return (
    <div className="ar-sonuc" role="status">
      <h2>Sonuç</h2>
      {ana ? <p className="ar-ana">{ana}</p> : <p>Sonucu görmek için kutuları doldurun, işaretli değerleri düzeltin.</p>}
      {ana && satirlar.length > 0 && <dl>{satirlar.filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {ana && not && <p className="ar-not">{not}</p>}
    </div>
  );
}

export function Urunler({ liste, hepsi, etiket, h: H = 'h2' }) {
  return (
    <section className="ar-urunler" aria-label="Uygun ürünler">
      <H>{liste.length ? 'Sonuca uygun ürünler' : 'Ürünlere bakın'}</H>
      {liste.length > 0 && (
        <ul>
          {liste.map((p) => (
            <li key={p.sku}><a href={`/urun/${p.slug}`}>
              <SafeImg src={p.thumb} alt="" width={240} height={240} />
              <span>{p.name}</span>
              {etiket(p) && <em>{etiket(p)}</em>}
              <strong>{priceText(p.price)}{p.birim && <small> {birimLabel(p.birim)}</small>}</strong>
            </a></li>
          ))}
        </ul>
      )}
      <a className="am-more" href={hepsi[1]}>{hepsi[0]}</a>
    </section>
  );
}

const Duzen = ({ form, sonuc }) => <div className="ar-hesap"><form className="ar-form" onSubmit={(e) => e.preventDefault()} aria-label="Hesaplama bilgileri">{form}</form>{sonuc}</div>;
const adetli = (p) => (p.adet > 1 ? `${p.adet} adet gerekir` : '');

function Zincir({ urunler, hepsi }) {
  const [d, setD] = useState('5');
  const [b, setB] = useState('1');
  const [g, setG] = useState('0');
  const [t, setT] = useState('9');
  const [kat, setKat] = useState('7');
  const [cap, setCap] = useState('8');
  const v = { derinlik: sayi(d, 0.5, 60), bas: sayi(b, 0, 5), gonderici: sayi(g, 0, 5), tekne: sayi(t, 2, 40) };
  const ok = Object.values(v).every((x) => x !== null);
  const r = ok ? zincirBoyu({ ...v, kat: Number(kat), cap: Number(cap) }) : null;
  return (
    <>
      <Kayitli doldur={(t) => yaz([t.boy, setT], [t.zincir, setCap])} />
      <Duzen form={<>
        <Sayi ad="Göstergedeki derinlik" birim="m" v={d} set={setD} min={0.5} max={60} />
        <Sayi ad="Baş makarasının sudan yüksekliği" birim="m" v={b} set={setB} min={0} max={5} />
        <Sayi ad="Göndericinin su altındaki payı" birim="m" v={g} set={setG} min={0} max={5} yardim="Gösterge su yüzeyinden ölçüyorsa 0 kalsın." />
        <Sayi ad="Tekne boyu" birim="m" v={t} set={setT} min={2} max={40} />
        <Secim ad="Hava ve süre" v={kat} set={setKat} liste={[['5', 'Sakin, kısa duruş (5 kat)'], ['7', 'Geceleme (7 kat)'], ['10', 'Sert hava (10 kat)']]} />
        <Secim ad="Zincir çapı" v={cap} set={setCap} liste={[6, 7, 8, 10, 12, 13, 14].map((n) => [String(n), `${n} mm`])} />
      </>} sonuc={<Sonuc ana={r && `${y(r.boy)} metre zincir`} satirlar={r ? [['Toplam yükseklik', `${y(r.yukseklik, 1)} m`], ['Salınma yarıçapı, en çok', `${y(r.yaricap)} m`], [`${cap} mm zincirin ağırlığı`, `yaklaşık ${y(r.kg)} kg`]] : []} not={r?.agir ? AGIR_ZINCIR_NOTU : ''} />} />
      <Urunler liste={r ? urunler.filter((u) => u.deger === Number(cap)).slice(0, 4) : []} hepsi={hepsi} etiket={() => ''} />
    </>
  );
}

function Usturmaca({ urunler, hepsi }) {
  const [boy, setBoy] = useState('9');
  const [acik, setAcik] = useState(false);
  const [iki, setIki] = useState(true);
  const b = sayi(boy, 2, 30);
  const r = b ? usturmaca({ boy: b, acik, iki }) : null;
  return (
    <>
      <Kayitli doldur={(t) => yaz([t.boy, setBoy])} />
      <Duzen form={<>
        <Sayi ad="Tekne boyu" birim="m" v={boy} set={setBoy} min={2} max={30} />
        <Onay ad="Rüzgâra açık yerde kışlıyor" v={acik} set={setAcik} />
        <Onay ad="Kıçtankara bağlı, iki yanında komşu tekne var" v={iki} set={setIki} />
      </>} sonuc={<Sonuc ana={r && `En az ${y(r.cap, 1)} cm çap, ${r.toplam} adet`} satirlar={r ? [['Bir bordada', `${r.borda} adet`], iki && ['İki bordada', `${r.toplam} adet`]] : []} not="Ürün ölçüsünde ilk sayı çaptır: 21 x 62 cm usturmaçanın çapı 21 cm'dir." />} />
      <Urunler liste={r ? uygunlar(urunler, r.cap, { tavan: 1.5 }) : []} hepsi={hepsi} etiket={(p) => `Çap ${y(p.deger, 1)} cm`} />
    </>
  );
}

/** Boya hesabına yetmeyen kayıt: eksik ölçülerin adları. */
const boyaEksik = (t) => [t.tip !== 'motorlu' && !t.suhatti && 'Su hattı boyu', !t.en && 'En', t.tip !== 'motorlu' && !t.cekim && 'Su çekimi'].filter(Boolean);

function Boya({ urunler, hepsi }) {
  const [tip, setTip] = useState('motorlu');
  const [boy, setBoy] = useState('7,5');
  const [en, setEn] = useState('2,5');
  const [cekim, setCekim] = useState('1,8');
  const [kat, setKat] = useState('2');
  const [verim, setVerim] = useState('6,8');
  const yelken = tip !== 'motorlu';
  const v = { boy: sayi(boy, 2, 40), en: sayi(en, 0.8, 12), cekim: yelken ? sayi(cekim, 0.3, 5) : 0, verim: sayi(verim, 2, 15) };
  const r = Object.values(v).every((x) => x !== null) ? zehirliBoya({ tip, ...v, kat: Number(kat) }) : null;
  const kutular = r ? urunler.map((u) => ({ ...u, adet: Math.ceil(r.litre / u.deger - 1e-9) })).filter((u) => u.adet <= 12 && (u.deger > 2 || r.litre <= 2.5)) : [];
  const marka = new Map();
  for (const u of kutular) { const k = u.name.split(/ (?:Yumuşak|Sert|Zehirli)/)[0]; if (!marka.has(k)) marka.set(k, u); }
  return (
    <>
      <Kayitli eksik={(t) => { const e = boyaEksik(t); return e.length > 0 && `${e.join(', ')} kayıtlı değil, aşağıya yazın. `; }} doldur={(t) => {
        setTip(t.tip);
        // Kayıtta olmayan ölçünün kutusu örnek değerle kalmaz, boşalır: litre başka teknenin ölçüsüyle hesaplanmasın.
        const tr = (v) => (v ? String(v).replace('.', ',') : '');
        setBoy(tr(t.tip === 'motorlu' ? t.boy : t.suhatti));
        setEn(tr(t.en));
        setCekim(tr(t.cekim));
        return 1;
      }} />
      <Duzen form={<>
        <Secim ad="Gövde" v={tip} set={setTip} liste={Object.entries(GOVDE).map(([k, [t]]) => [k, t])} />
        <Sayi ad={yelken ? 'Su hattı boyu' : 'Tam boy'} birim="m" v={boy} set={setBoy} min={2} max={40} />
        <Sayi ad="En" birim="m" v={en} set={setEn} min={0.8} max={12} />
        {yelken && <Sayi ad="Su çekimi" birim="m" v={cekim} set={setCekim} min={0.3} max={5} />}
        <Secim ad="Kat sayısı" v={kat} set={setKat} liste={[['1', '1 kat'], ['2', '2 kat'], ['3', '3 kat']]} />
        <Sayi ad="Bir litrenin örttüğü alan" birim="m²" v={verim} set={setVerim} min={2} max={15} yardim="Kutudaki m² ÷ kutunun litresi x 0,8." />
      </>} sonuc={<Sonuc ana={r && `Yaklaşık ${y(r.litre, 1)} litre zehirli boya`} satirlar={r ? [['Su altı yüzeyi', `${y(r.yuzey, 1)} m²`], ['Boyanacak toplam', `${y(r.toplam, 1)} m²`]] : []} not="Su hattındaki ek kat toplamın içindedir. Hesap yaklaşıktır, kutuya göre yukarı yuvarlayın." />} />
      <Urunler liste={[...marka.values()].slice(0, 4)} hepsi={hepsi} etiket={(p) => `${y(p.deger, 3)} L kutudan yaklaşık ${p.adet} adet`} />
    </>
  );
}

const ORNEK = [['Buzdolabı', '45', '12'], ['LED ışıklar', '10', '5'], ['Hidrofor', '60', '0,5'], ['Demir feneri', '3', '10'], ['Telefon', '20', '4']];
function Aku({ urunler, hepsi }) {
  const [l, setL] = useState(ORNEK.map(([ad, w, saat], id) => ({ id, ad, w, saat })));
  const [gun, setGun] = useState('2');
  const [tip, setTip] = useState('lityum');
  const put = (id, k, v) => setL((x) => x.map((c) => (c.id === id ? { ...c, [k]: v } : c)));
  const dolu = l.filter((c) => c.w.trim() || c.saat.trim()).map((c) => ({ w: sayi(c.w, 0, 5000), saat: sayi(c.saat, 0, 24) }));
  const ok = dolu.length > 0 && dolu.every((c) => c.w !== null && c.saat !== null);
  const r = ok ? aku({ cihazlar: dolu, gun: Number(gun), lityum: tip === 'lityum' }) : null;
  const var_ = r && r.wh > 0;
  return (
    <>
      <Duzen form={<>
        <fieldset className="ar-cihaz">
          <legend>Cihazlar</legend>
          <div className="ar-cihaz-bas" aria-hidden="true"><span>Cihaz</span><span>Watt</span><span>Saat / gün</span><span /></div>
          {l.map((c, i) => (
            <div key={c.id} className="ar-cihaz-s">
              <input aria-label={`${i + 1}. cihazın adı`} value={c.ad} onChange={(e) => put(c.id, 'ad', e.target.value)} maxLength={30} />
              <input aria-label={`${c.ad || `${i + 1}. cihaz`}, watt`} inputMode="decimal" value={c.w} onChange={(e) => put(c.id, 'w', e.target.value)} maxLength={6} aria-invalid={(c.w.trim() !== '' && sayi(c.w, 0, 5000) === null) || undefined} />
              <input aria-label={`${c.ad || `${i + 1}. cihaz`}, günde kaç saat`} inputMode="decimal" value={c.saat} onChange={(e) => put(c.id, 'saat', e.target.value)} maxLength={5} aria-invalid={(c.saat.trim() !== '' && sayi(c.saat, 0, 24) === null) || undefined} />
              <button type="button" aria-label={`${c.ad || `${i + 1}. cihaz`} satırını sil`} onClick={() => setL((x) => x.filter((y2) => y2.id !== c.id))} disabled={l.length === 1}>×</button>
            </div>
          ))}
          {l.length < 15 && <button type="button" className="ar-ekle" onClick={() => setL((x) => [...x, { id: Math.max(...x.map((c) => c.id)) + 1, ad: '', w: '', saat: '' }])}>Cihaz ekle</button>}
          {!ok && <small className="is-bad">Her cihaza watt (en çok 5.000) ve günlük saat (en çok 24) yazın.</small>}
        </fieldset>
        <Secim ad="Motorsuz kalınacak süre" v={gun} set={setGun} liste={[1, 2, 3, 4, 5].map((n) => [String(n), `${n} gün`])} />
        <Secim ad="Akü tipi" v={tip} set={setTip} liste={[['lityum', 'Lityum (LiFePO4)'], ['agm', 'AGM ya da jel']]} />
      </>} sonuc={<Sonuc ana={var_ && `En az ${y(Math.ceil(r.kapasite))} Ah akü (12 V)`} satirlar={var_ ? [['Günlük enerji', `${y(r.wh)} Wh`], ['Günlük tüketim, 12 V', `${y(r.gunluk, 1)} Ah`]] : []} />} />
      <Urunler liste={var_ ? uygunlar(urunler, r.kapasite, { coklu: 4, tur: tip }) : []} hepsi={hepsi} etiket={(p) => `${y(p.deger)} Ah${p.adet > 1 ? `, ${adetli(p)}` : ''}`} />
    </>
  );
}

function Panel({ urunler, hepsi }) {
  const [ah, setAh] = useState('45');
  const [ay, setAy] = useState('Ağustos');
  const [golge, setGolge] = useState(false);
  const a = sayi(ah, 1, 1000);
  const r = a ? gunesPaneli({ ah: a, ay, golge }) : null;
  return (
    <>
      <Duzen form={<>
        <Sayi ad="Günlük tüketim, 12 V" birim="Ah" v={ah} set={setAh} min={1} max={1000} yardim={<>Bilmiyorsanız <a href="/araclar/aku-kapasitesi">akü hesabından</a> bulun.</>} />
        <Secim ad="Tekneyi kullandığınız en az güneşli ay" v={ay} set={setAy} liste={Object.keys(ISINIM).map((k) => [k, k])} yardim="Ayınız listede yoksa ondan daha az güneşli olanı seçin." />
        <Onay ad="Direk ya da bumba gölgesi düşüyor" v={golge} set={setGolge} />
      </>} sonuc={<Sonuc ana={r && `En az ${y(r.watt)} W güneş paneli`} satirlar={r ? [[`${ay} ayı günlük ışınımı`, `${y(ISINIM[ay], 2)} kWh/m²`]] : []} not="Çıkan gücün bir üstündeki paneli seçin." />} />
      <Urunler liste={r ? uygunlar(urunler, r.watt, { coklu: 2, tavan: 1.8 }) : []} hepsi={hepsi} etiket={(p) => `${y(p.deger)} W${p.adet > 1 ? `, ${adetli(p)}` : ''}`} />
    </>
  );
}

function Kablo({ urunler, hepsi }) {
  const [a, setA] = useState('20');
  const [m, setM] = useState('5');
  const [volt, setVolt] = useState('12');
  const [kayip, setKayip] = useState('3');
  const [mak, setMak] = useState(false);
  const akim = sayi(a, 0.1, 250);
  const mesafe = sayi(m, 0.2, 50);
  const r = akim && mesafe ? kablo({ akim, mesafe, volt: Number(volt), kayip: Number(kayip), makine: mak }) : null;
  return (
    <>
      <Kayitli doldur={(t) => yaz([t.volt, setVolt])} />
      <Duzen form={<>
        <Sayi ad="Cihazın çektiği akım" birim="A" v={a} set={setA} min={0.1} max={250} yardim="Watt yazıyorsa volta bölün: 240 W ÷ 12 V = 20 A." />
        <Sayi ad="Akü ile cihaz arası kablo yolu" birim="m" v={m} set={setM} min={0.2} max={50} yardim="Tek yön. Dönüş kablosunu araç ekler." />
        <Secim ad="Tesisat gerilimi" v={volt} set={setVolt} liste={[['12', '12 V'], ['24', '24 V']]} />
        <Secim ad="İzin verilen kayıp" v={kayip} set={setKayip} liste={[['3', 'Yüzde 3: motor, pompa, elektronik'], ['10', 'Yüzde 10: aydınlatma']]} />
        <Onay ad="Kablo makine dairesinden geçiyor" v={mak} set={setMak} />
      </>} sonuc={r && !r.kesit
        ? <Sonuc ana="95 mm² tek kablo yetmiyor" satirlar={[r.neden === 'akim' ? ['95 mm² ile en çok', `${y(r.enCok)} A`] : ['Kayıp için gereken kesit', `${y(r.gerek, 1)} mm²`]]}
          not={r.neden === 'akim' ? 'Bu akım için hattı deniz elektrikçisi tasarlamalıdır.' : `Mesafeyi kısaltın${volt === '12' ? ', 24 V sistem düşünün' : ''} ya da deniz elektrikçisine danışın.`} />
        : <Sonuc ana={r && `En az ${y(r.kesit, 1)} mm² kablo`} satirlar={r ? [['Gerilim kaybı', `${y(r.dusum, 2)} V (${r.yuzde < 0.1 ? "yüzde 0,1'den az" : `yüzde ${y(r.yuzde, 1)}`})`], ['Bu kablonun akım sınırı', `${y(r.sinir)} A`], ['Sigorta en çok', `${y(r.sigorta, 1)} A`]] : []} not="Sigorta değeri cihazın kılavuzundan alınır, yukarıdaki sınırı aşmaz." />} />
      <Urunler liste={r?.kesit ? uygunlar(urunler, r.kesit, { tavan: 2.6 }) : []} hepsi={hepsi} etiket={(p) => `${y(p.deger, 1)} mm²`} />
    </>
  );
}

const TUR = { 'zincir-boyu': Zincir, 'usturmaca-olcusu': Usturmaca, 'zehirli-boya': Boya, 'aku-kapasitesi': Aku, 'gunes-paneli': Panel, 'kablo-kesiti': Kablo };
export default function Arac({ slug, urunler, hepsi }) {
  const T = TUR[slug];
  return <T urunler={urunler} hepsi={hepsi} />;
}
