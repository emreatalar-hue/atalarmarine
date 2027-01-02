'use client';
import { useEffect, useState } from 'react';
import { GOVDE, usturmaca, uygunlar, zehirliBoya } from '@/lib/arac-hesap.js';
import { MOTOR, SINIR, ZINCIR, hatalar, temizle } from '@/lib/teknem.js';
import { teknemYaz, useTeknem } from './Teknem.js';
import { Urunler } from './Arac.js';

const BOS = { ad: '', tip: 'motorlu', boy: '', en: '', suhatti: '', cekim: '', motor: '', volt: '12', zincir: '' };
const y = (n, d = 1) => n.toLocaleString('tr-TR', { maximumFractionDigits: d });
const metin = (t) => Object.fromEntries(Object.entries(BOS).map(([k, b]) => [k, t[k] === null || t[k] === undefined ? b : typeof t[k] === 'number' ? y(t[k], 2) : t[k]]));

/** Teknem sayfası: tekne bilgisi formu (misafirde tarayıcıda, üyede hesapta saklanır) ve ölçülere göre hazır sonuçlar. */
export default function TeknemForm({ usturmacalar, boyalar }) {
  const { tekne, ready, uye, hesapta } = useTeknem();
  const [f, setF] = useState(BOS);
  const [mesaj, setMesaj] = useState('');
  useEffect(() => { if (ready && tekne) setF(metin(tekne)); }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const [bos, setBos] = useState(false);
  const bad = [...hatalar(f), ...(bos && !f.boy.trim() ? ['boy'] : [])];
  const put = (k) => (e) => { setMesaj(''); setF((x) => ({ ...x, [k]: e.target.value })); };
  const sayiKutu = (k, ad, yardim, zorunlu = false) => (
    <label className="ar-alan"><span>{ad}</span>
      <span className="ar-kutu"><input inputMode="decimal" value={f[k]} onChange={put(k)} maxLength={6} required={zorunlu} aria-invalid={bad.includes(k) || undefined} aria-describedby={`tk-${k}`} /><span aria-hidden="true">m</span></span>
      <small id={`tk-${k}`} className={bad.includes(k) ? 'is-bad' : ''}>{bad.includes(k) ? `${y(SINIR[k][0])} ile ${y(SINIR[k][1])} arasında yazın.` : yardim}</small>
    </label>
  );
  const [bekle, setBekle] = useState(false);
  const yaz = async (t, mesajlar) => {
    setBekle(true);
    const r = await teknemYaz(t);
    setBekle(false);
    setMesaj(r.error || (r.hesap ? mesajlar[1] : mesajlar[0]));
    return !r.error;
  };
  const kaydet = (e) => {
    e.preventDefault();
    const t = temizle(f);
    if (!f.boy.trim()) { setBos(true); return setMesaj('Tam boyu yazın.'); }
    if (!t || bad.length) return setMesaj('İşaretli değerleri düzeltin.');
    return yaz(t, ['Tekneniz bu cihaza kaydedildi.', 'Tekneniz hesabınıza kaydedildi.']);
  };
  const yelken = f.tip !== 'motorlu';
  const u = tekne ? usturmaca({ boy: tekne.boy }) : null;
  const govdeBoy = tekne && (tekne.tip === 'motorlu' ? tekne.boy : tekne.suhatti);
  const b = tekne && govdeBoy && tekne.en && (tekne.tip === 'motorlu' || tekne.cekim) ? zehirliBoya({ tip: tekne.tip, boy: govdeBoy, en: tekne.en, cekim: tekne.cekim || 0 }) : null;
  const boya = b ? boyalar.filter((p) => b.litre <= 2.5 || p.deger > 2).map((p) => ({ ...p, adet: Math.ceil(b.litre / p.deger - 1e-9) })).filter((p) => p.adet <= 12).slice(0, 4) : [];
  return (
    <>
      <form className="ar-form tk-form" onSubmit={kaydet} noValidate aria-label="Tekne bilgileri">
        <label className="ar-alan"><span>Tekne adı (isteğe bağlı)</span><input value={f.ad} onChange={put('ad')} maxLength={40} autoComplete="off" /></label>
        <label className="ar-alan"><span>Gövde</span><select value={f.tip} onChange={put('tip')}>{Object.entries(GOVDE).map(([k, [t]]) => <option key={k} value={k}>{t}</option>)}</select></label>
        {sayiKutu('boy', 'Tam boy', 'Ruhsatta ya da bağlama kütüğünde yazar.', true)}
        {yelken && sayiKutu('suhatti', 'Su hattı boyu', 'Boya hesabı için. Bilmiyorsanız boş bırakın.')}
        {sayiKutu('en', 'En', 'Boya hesabı için.')}
        {sayiKutu('cekim', 'Su çekimi', 'Salmanın ya da karinanın en derin noktası.')}
        <label className="ar-alan"><span>Motor markası</span><select value={f.motor} onChange={put('motor')}><option value="">Seçilmedi</option>{MOTOR.map((m) => <option key={m}>{m}</option>)}</select></label>
        <label className="ar-alan"><span>Tesisat gerilimi</span><select value={f.volt} onChange={put('volt')}><option value="12">12 V</option><option value="24">24 V</option></select></label>
        <label className="ar-alan"><span>Zincir çapı</span><select value={f.zincir} onChange={put('zincir')}><option value="">Bilmiyorum</option>{ZINCIR.map((n) => <option key={n} value={n}>{n} mm</option>)}</select></label>
        <div className="tk-dugme">
          <button type="submit" className="pk-btn" disabled={bekle || !ready}>{uye && !hesapta ? 'Hesabıma kaydet' : tekne ? 'Değişikliği kaydet' : 'Teknemi kaydet'}</button>
          {tekne && <button type="button" className="ar-ekle" disabled={bekle} onClick={async () => { if (await yaz(null, ['Tekne kaydı silindi.', 'Tekne kaydı silindi.'])) setF(BOS); }}>Kaydı sil</button>}
          <p role="status">{mesaj}</p>
          <p className="tk-not">{uye
            ? hesapta || !tekne ? 'Bilgiler üyelik hesabınızda şifreli saklanır, giriş yaptığınız her cihazda görünür.' : 'Bu tekne yalnız bu cihazda kayıtlı. “Hesabıma kaydet”e basarsanız giriş yaptığınız her cihazda görünür.'
            : <>Bilgiler yalnız bu cihazdaki tarayıcıda durur, bize gönderilmez. Her cihazda görmek için <a href="/giris">giriş yapın</a> ve hesabınıza kaydedin.</>} <a href="/kvkk">KVKK aydınlatma metni</a></p>
        </div>
      </form>
      {tekne && (
        <div className="tk-sonuc">
          <h2>{tekne.ad ? `${tekne.ad} için` : 'Tekneniz için'}</h2>
          <section>
            <h3>Usturmaça</h3>
            <p>Korunaklı marinada en az <strong>{y(u.cap)} cm çap</strong>, her bordaya <strong>{u.borda} adet</strong>. <a href="/araclar/usturmaca-olcusu">Açık yer için hesaplayın</a></p>
            <Urunler h="h4" liste={uygunlar(usturmacalar, u.cap, { tavan: 1.5 })} hepsi={['Bütün usturmaçalar', '/kategori/tekne-guverte/usturmaca-ve-ekipmani']} etiket={(p) => `Çap ${y(p.deger)} cm`} />
          </section>
          <section>
            <h3>Zehirli boya</h3>
            {b ? <>
              <p>İki kat için yaklaşık <strong>{y(b.litre)} litre</strong>; su altı yüzeyi {y(b.yuzey)} m². <a href="/araclar/zehirli-boya">Ayrıntılı hesap</a></p>
              <Urunler h="h4" liste={boya} hepsi={['Bütün zehirli boyalar', '/kategori/tekne-boya-bakim/zehirli-boya']} etiket={(p) => `${y(p.deger, 3)} L kutudan yaklaşık ${p.adet} adet`} />
            </> : <p>Litreyi hesaplamak için {tekne.tip === 'motorlu' ? 'en ölçüsünü' : 'en, su hattı boyu ve su çekimini'} de yazın.</p>}
          </section>
          <section>
            <h3>Hesaplar ve motorunuz</h3>
            <p>Zincir ve kablo araçları tekne bilgilerinizle açılır.</p>
            <p className="ar-bag"><a href="/araclar/zincir-boyu">Zincir boyu</a><a href="/araclar/kablo-kesiti">Kablo kesiti, {tekne.volt} V</a>{tekne.motor && <a href={`/ara?q=${encodeURIComponent(tekne.motor)}`}>{tekne.motor} ürünleri</a>}<a href="/kategori/tekne-motor-aksami">Motor aksamı</a></p>
          </section>
        </div>
      )}
    </>
  );
}
