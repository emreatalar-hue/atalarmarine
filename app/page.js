import SetListe from '@/components/SetListe.js';
import { setler } from '@/lib/set-urun.js';
import AracListe from '@/components/AracListe.js';
import './blog/blog.css';
import BlogCard from '@/components/BlogCard.js';
import { livePosts } from '@/lib/blog.js';
import { brandLogos } from '@/lib/brand-logos.js';
import { postImage, postProducts } from '@/lib/blog-data.js';
import { headers } from 'next/headers';
import ProductTile from '@/components/ProductTile.js';
import RouteMap from '@/components/RouteMap.js';
import Tabs from '@/components/Tabs.js';
import { hasStock, menuGroups } from '@/lib/catalog.js';
import { ALT_ADRESLER, kisayollar } from '@/lib/kisayol.js';
import { catThumb } from '@/lib/kategori-gorsel.js';
import { waHref, waAsk, telHref } from '@/lib/contact.js';
import { toDepartments } from '@/lib/departments.js';
import { homeData, heroProducts, visibleHero, TOP_CATEGORIES } from '@/lib/home.js';
import { priceText } from '@/lib/ui-money.js';
import HeroSlider from '@/components/HeroSlider.js';
import { nf } from '@/lib/ui-money.js';
import { sellerInfo } from '@/lib/shop.js';
import { SITE_NAME, SITE_EMAIL, HOME_TITLE, HOME_DESCRIPTION, websiteJsonLd } from '@/lib/brand.js';

export const dynamic = 'force-dynamic';
// Ana sayfa kendi adresini canonical gösterir. Başlık/açıklama lib/brand.js'ten. openGraph kök düzendekinin yerine geçtiği için site
// bilgileri burada yeniden verilir.
export const metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'tr_TR', url: '/', title: HOME_TITLE, description: HOME_DESCRIPTION },
};

const DAY = [
  ['sabah', 'Sabah balığa'],
  ['oglen', 'Öğlen koya'],
  ['sualti', 'Suyun altına'],
  ['yankoy', 'Yan koya, sessizce'],
  ['aksam', 'Akşam güverteye'],
];
const LOGOS = ['mercury', 'tohatsu', 'tomking', 'epropulsion', 'torqeedo', 'highfield', 'joker', 'x-cape', 'humminbird', 'vitrifrigo', 'connelly', 'sublue'];

// Kapaktaki ürün afişleri (sıra Emre'nin isteği, 2026-12-25). Değerler data/ozellik/su.json ya da ürünün teknik özellikleriyle aynıdır; fiyat ve stok canlı okunur (lib/home.js heroProducts).
const HERO = [
  { key: 'navbow', label: 'Navbow', word: 'Navbow', name: 'Sublue Navbow', alt: 'Sublue Navbow su altı scooter', href: '/kategori/su-alti-scooter', facts: [['40 m', 'derinlik sınırı'], ['2 m/s', 'en yüksek hız'], ['4,5 kg', 'ağırlık']], text: 'İki pervane, tek elle kullanım. Şnorkelle gezerken palet çırpmadan ilerleyin.' },
  { key: 'ultralite', label: 'Ultralite 290', word: 'Ultralite', name: 'Highfield Ultralite 290', alt: 'Highfield Ultralite 290 alüminyum tabanlı şişme bot, üstten görünüm', href: '/kategori/sisme-bot', facts: [['39 kg', 'ağırlık'], ['4 kişi', 'kapasite'], ['10 HP', 'en yüksek motor']], text: 'Alüminyum taban, 2,90 metre boy. Kıyıya çekmesi kolay, hafif servis botu.' },
  { key: 'vapor', label: 'Vapor', word: 'Vapor', name: 'Sublue Vapor', alt: 'Sublue Vapor su altı scooter, kırmızı siyah', href: '/kategori/su-alti-scooter', facts: [['2,8 m/s', 'en yüksek hız'], ['384,8 Wh', 'batarya'], ['40 m', 'derinlik sınırı']], text: 'Ekranı önünüzde, gücü elinizde. Hızı sevenler için tek gövdeli scooter.' },
  { key: 'sup', label: 'Kürek sörfü', word: 'Kürek sörfü', name: 'Connelly Classic kürek sörfü', alt: 'Connelly Classic kürek sörfü tahtası, bordo kırmızı desenli, üstten görünüm', href: '/kategori/tekne-su-sporu/kurek-sorfu', facts: [['305-366 cm', 'üç boy'], ['Karbon', 'kürek dahil'], ['3 fin', 'naylon']], text: 'Şişirme derdi yok: sert epoksi gövde suya indiği an hazır. Yeni başlayanlar ve orta seviye kürekçiler için üç boy.' },
  { key: 'spirit2', label: 'Spirit 2', word: 'Spirit 2', name: 'ePropulsion Spirit 2', alt: 'Kıyıda bir teknenin kıçına bağlı ePropulsion Spirit 2 elektrikli dıştan takma motor', href: '/kategori/deniz-motoru/elektrikli', facts: [['2 kW', 'güç'], ['1.539 Wh', 'çıkarılabilir batarya'], ['Yeke', 'kumanda']], text: 'Benzin taşımadan koydan koya. Bataryası üzerinde, küçük tekne ve şişme bot için.' },
  { key: 'buzdolabi', label: 'Buzdolabı', word: 'Buzdolabı', name: 'Vitrifrigo portatif buzdolabı 45 litre', alt: 'Vitrifrigo 45 litre portatif buzdolabı ve dondurucu, tik güvertede', href: '/kategori/tekne-kabin/buzdolabi', facts: [['45 litre', 'hacim'], ['-22 °C', 'en düşük sıcaklık'], ['20,5 kg', 'ağırlık']], text: 'Soğutur da dondurur da. 12/24 V tekne aküsüyle ya da evdeki prizle çalışır.' },
  { key: 'balik', label: 'Balık bulucu', word: 'Balık bulucu', name: 'Humminbird Helix 7 G4', alt: 'Humminbird Helix 7 balık bulucu, ekranında sonar ve harita', href: '/kategori/tekne-elektronik/humminbird-balik-bulucu', facts: [['7 inç', 'renkli ekran'], ['365 m', 'en fazla derinlik'], ['GPS', 'yerleşik']], text: 'CHIRP sonar ile harita aynı ekranda. Standart göndericisiyle gelir.' },
  { key: 'suex', label: 'Suex', word: 'Suex', name: 'Suex Goldfinder-XK', alt: 'Suex Goldfinder-XK dalış su altı scooter, altın rengi gövde', href: '/kategori/su-alti-scooter', facts: [['1.340 Wh', 'batarya'], ['375 N', 'itiş'], ['200 m', 'derinlik sınırı']], text: 'Uzun menzilli teknik dalış için. Seyir hızında 360 dakikaya varan süre.' },
  { key: 'ringo', label: 'Ringo', word: 'Ringo', name: 'Connelly Hot Rod ringo', alt: 'Connelly Hot Rod ringo, mavi üstüne alev desenli, üstten görünüm', href: '/kategori/tekne-su-sporu', facts: [['152 cm', 'en ve boy'], ['4 adet', 'tutamak'], ['1 yetişkin', 'ya da 2 küçük kişi']], text: 'Teknenin arkasında köpüğün üstünde kayın. Taşıması ve şişirmesi kolay, hareketli bir tüp.' },
  { key: 'mako', label: 'Mako', word: 'Mako', name: 'Asiwo Mako elektrikli yüzme tahtası', alt: 'Asiwo Mako elektrikli yüzme tahtası, sarı, motorlu alt yüzü', href: '/kategori/su-alti-scooter', facts: [['2,6 kg', 'batarya dahil'], ['3 hız', 'kademesi'], ['60 dakika', 'yavaş kademede']], text: 'Yüzme tahtası gibi tutun, motoru çeksin. Havuzda ve sakin kıyıda, su üstünde.' },
  { key: 'mangal', label: 'Mangal', word: 'Mangal', name: 'Magma Marine Kettle gazlı mangal', alt: 'Magma Marine Kettle gazlı tekne mangalı, kapağı açık, üstünde mısır, köfte ve sebze', href: '/kategori/tekne-kabin', facts: [['368 mm', 'çap'], ['Gazlı', 'köz derdi yok'], ['Kapaklı', 'yuvarlak gövde']], text: 'Akşam koyda demirliyken sofrayı güverteye kurun. Montaj kiti teknenizdeki raya ya da yuvaya göre ayrıca seçilir.' },
  { key: 'irgat', label: 'Irgat', word: 'Irgat', name: 'Quick Regal tamburlu ırgat', alt: 'Quick Regal paslanmaz çelik tamburlu ırgat, tik güvertede', href: '/kategori/tekne-demirleme-rihtim/irgat', facts: [['1.700 W', 'motor gücü'], ['14-16 m', 'uygun tekne boyu'], ['1.200 kg', 'en yüksek çekme']], text: 'Demiri elle çekmeyin. Zincir stoperi gövdenin içinde, tambur halat işlerine hazır.' },
  { key: 'pusula', label: 'Pusula', word: 'Pusula', name: 'Ritchie Globemaster FD600', alt: 'Ritchie Globemaster FD600 pusula, parlak paslanmaz kapaklı, dümen panelinde', href: '/kategori/tekne-navigasyon/pusula', facts: [['152 mm', 'düz kadran'], ['24 V', 'kırmızı gece ışığı'], ['Paslanmaz', 'parlak kapak']], text: 'Ekran kapansa da rotanız önünüzde. Büyük kadranı dümenden birkaç adım geriden de okunur.' },
];

/** public/ana fotoğraflarının sürümü: aynı adla dosya değişince artırılır, yoksa tarayıcı 7 gün eskisini gösterir. */
const ANA_V = 3;

/** Fotoğraf: [dosya, genişlikler, en, boy]; dosyalar public/ana altındadır. */
function Photo({ f, w, width, height, alt, sizes = '100vw', className, eager = false }) {
  const url = (n) => `/ana/${f}-${n}.webp?v=${ANA_V}`;
  return (
    <img className={className} src={url(w.at(-1))} srcSet={w.length > 1 ? w.map((n) => `${url(n)} ${n}w`).join(', ') : undefined} sizes={w.length > 1 ? sizes : undefined} width={width} height={height} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager && alt ? 'high' : undefined} decoding={eager ? undefined : 'async'} />
  );
}
const Tiles = ({ items }) => (items?.length ? <ul className="am-tiles">{items.map((p) => <ProductTile key={p.id} p={p} />)}</ul> : null);

export default async function HomePage() {
  // Ürünler okunamazsa (ör. veritabanı hatası) sayfa ürünsüz de açılır.
  const [hero, data, menu] = await Promise.all([heroProducts().catch(() => ({})), homeData().catch(() => ({ sections: {}, tabs: [], brands: [] })), menuGroups().catch(() => [])]);
  const afisler = visibleHero(HERO, hero);
  const depts = toDepartments(menu);
  const names = Object.fromEntries(menu.map((c) => [c.slug, c.name]));
  const seller = sellerInfo();
  const posts = livePosts().slice(0, 4);
  const setList = await setler().catch(() => []);
  const blogProducts = await postProducts(posts).catch(() => new Map());
  const nonce = (await headers()).get('x-nonce') || undefined;
  const siteLd = websiteJsonLd(process.env.APP_URL || 'https://atalarmarine.com');
  // Bağlantı: listedeki ilk stoklu kategori ([slug, metin, alt adres]).
  const more = (...opts) => {
    const o = opts.find(([slug]) => names[slug]);
    return o ? <a className="am-more" href={`/kategori/${o[0]}${o[2] || ''}`}>{o[1]}</a> : null;
  };
  // Alt kategoriye giden kısayolun stoku ayrıca sorulur; okunamazsa kısayol yerinde kalır.
  const altStok = Object.fromEntries(await Promise.all(ALT_ADRESLER().map(async (u) => [u, await hasStock(...u.split('/')).catch(() => true)])));
  const balloons = kisayollar((u) => Boolean(names[u.split('/')[0]]) && altStok[u] !== false);
  const brandKeys = new Set(data.brands.map((b) => b.key));
  // Marka vitrini: yalnız logolar (Emre'nin isteği, 2026-12-28). Önce öne çıkan markalar, ardından ürünü en çok olanlar; logosu olmayan marka yazılmaz.
  const withLogo = new Set(brandLogos());
  const nameOf = (k) => data.brands.find((b) => b.key === k)?.name || k;
  const logos = [...LOGOS.filter((k) => brandKeys.has(k)), ...data.brands.map((b) => b.key).filter((k) => !LOGOS.includes(k))].filter((k) => withLogo.has(k)).slice(0, 24).map((k) => ({ key: k, name: nameOf(k) }));
  const { sabah, oglen, sualti, yankoy, aksam } = data.sections;
  return (
    <div className="am-home">
      <script type="application/ld+json" suppressHydrationWarning nonce={nonce} dangerouslySetInnerHTML={{ __html: JSON.stringify(siteLd).replace(/</g, '\\u003c') }} />
      <section className="pk-wrap am-first" aria-label="Kapak">
        <HeroSlider labels={['Deniz günü', ...afisler.map((h) => h.label)]}>
          <div>
            <div className="am-cover-box">
              <div className="am-cover">
                <Photo f="kapak" w={[960, 1280, 1920, 2880]} width="1920" height="1200" sizes="(max-width: 760px) 160vw, 100vw" alt="Turkuaz bir koyda demirli şişme bot ve yanında yüzen dalgıç, havadan görünüm" eager />
                <h1 id="kapak-b" className="am-cover-w"><span className="pk-sr">Atalar Marine, motor, bot ve tekne malzemeleri: </span><span>Deniz günü</span></h1>
                <Photo f="kapak-bot" w={[960, 1280, 1920, 2880]} width="1920" height="1200" sizes="(max-width: 760px) 160vw, 100vw" alt="" eager />
              </div>
              <ul className="am-cover-days">{DAY.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ul>
            </div>
            <div className="am-cover-note">
              <p>Motor, bot, su altı scooterı ve tekne malzemesi. Günün hangi saatindeyseniz oradan başlayın ya da doğrudan mağazaya geçin.</p>
              <a className="am-btn" href="#magaza">Mağazaya geçin</a>
            </div>
          </div>
          {afisler.map((h) => {
            const p = hero[h.key];
            return (
              <div key={h.key}>
                <div className={`am-cover-box is-${h.key}`}>
                  <div className="am-cover">
                    <Photo f={`afis-${h.key}`} w={[960, 1920, 2880]} width="1920" height="1200" sizes="(max-width: 760px) 160vw, 100vw" alt="" />
                    <p className="am-cover-w"><span>{h.word}</span></p>
                    <Photo f={`afis-${h.key}-on`} w={[960, 1920, 2880]} width="1920" height="1200" sizes="(max-width: 760px) 160vw, 100vw" alt={h.alt} />
                  </div>
                  <ul className="am-cover-facts">{h.facts.map(([v, t]) => <li key={t}><strong>{v}</strong> {t}</li>)}</ul>
                </div>
                <div className="am-cover-note">
                  <p><strong className="am-cover-brand">{h.name}</strong> {h.text}</p>
                  <div className="am-cover-buy">
                    {p?.price > 0 && <span className="am-cover-price">{priceText(p.price)}</span>}
                    <a className="am-btn" href={p ? `/urun/${p.slug}` : h.href}>{p ? 'Ürünü inceleyin' : 'Modelleri görün'}</a>
                  </div>
                </div>
              </div>
            );
          })}
        </HeroSlider>
      </section>

      {balloons.length > 0 && (
        <nav className="am-balloons pk-wrap" aria-label="Ürün türleri">
          <ul>
            {balloons.map(([img, t, href]) => (
              <li key={img}><a href={`/kategori/${href}`}><img src={`/ana/${img}-320.webp`} width="320" height="320" alt="" loading="lazy" decoding="async" /><span>{t}</span></a></li>
            ))}
          </ul>
        </nav>
      )}

      <ul className="am-cover-days is-below pk-wrap">{DAY.map(([id, t]) => <li key={id}><a href={`#${id}`}>{t}</a></li>)}</ul>

      <section className="am-day" id="sabah"><div className="pk-wrap am-12">
        <figure className="am-wide"><Photo f="sabah" w={[900, 2000]} width="2000" height="800" alt="Gün doğarken teknenin iki ucunda olta atan iki balıkçı" /><figcaption>Kıçtaki motor Tohatsu.</figcaption></figure>
        <div className="am-txt">
          <h2>Sabah balığa</h2>
          <p>Güneş çıkarken su genelde düzdür. Küçük bir tekneye uygun güçte bir motor ve dibi gösteren bir ekran yeter: balığın hangi derinlikte durduğunu görür, oltayı oraya indirirsiniz.</p>
          {more(['tekne-elektronik', 'Bütün elektronik'], ['tekne-balikcilik', 'Olta ve balıkçılık'], ['deniz-motoru', 'Bütün deniz motorları'])}
        </div>
        <Tiles items={sabah} />
      </div></section>

      <section className="am-day" id="oglen"><div className="pk-wrap am-12">
        <figure className="am-big"><Photo f="oglen" w={[800, 1700]} width="1700" height="1134" sizes="(max-width: 760px) 100vw, 66vw" alt="Teknenin çektiği ringoda oturup gülen üç kişi" /></figure>
        <div className="am-txt">
          <h2>Öğlen koya</h2>
          <p>Sıcak bastırınca ringoyu şişirin, ipi tekneye bağlayın. Kişi sayısına uygun modeli seçin; çekilen herkesin yeleği üstünde olsun, teknede bir kişi de hep arkaya baksın.</p>
          {more(['tekne-su-sporu', 'Bütün su sporu ürünleri'], ['su-alti-scooter', 'Yüzme tahtaları', '/yuzme-destekleyici'])}
        </div>
        <figure className="am-small-photo"><Photo f="oglen-2" w={[1000]} width="1000" height="634" alt="Mavi Connelly ringoda yüzüstü yatan dört kişi" /><figcaption>Fotoğraftaki ringo Connelly.</figcaption></figure>
        <Tiles items={oglen} />
      </div></section>

      <section className="am-day" id="sualti"><div className="pk-wrap am-12">
        <figure className="am-big"><Photo f="sualti" w={[800, 1500]} width="1500" height="1500" sizes="(max-width: 760px) 100vw, 56vw" alt="Sublue Navbow su altı scooterıyla dalan maskeli yüzücü" /><figcaption>Fotoğraftaki scooter Sublue Navbow.</figcaption></figure>
        <div className="am-txt">
          <h2>Suyun altına</h2>
          <p>Scooterı öne uzatın, sizi o çeksin. Palet çırpmadan ilerlersiniz. Ürün sayfasındaki derinlik cihazın sınırıdır; siz eğitiminizin izin verdiği derinlikte kalın.</p>
          {more(['su-alti-scooter', 'Bütün su altı scooterları'])}
        </div>
        <figure className="am-small-photo"><Photo f="sualti-2" w={[1100]} width="1100" height="825" alt="Kayalık dibin üstünde scooter kullanan iki dalgıç" /></figure>
        <Tiles items={sualti} />
      </div></section>

      <section className="am-day" id="yankoy"><div className="pk-wrap am-12">
        <div className="am-txt">
          <h2>Yan koya, sessizce</h2>
          <div>
            <p>Elektrikli motorda benzin kokusu olmaz, sesi de çok azdır; sohbet yarıda kalmaz. Bataryası üzerinde olan modellerde ayrı kutu da taşımazsınız.</p>
            {more(['deniz-motoru', 'Elektrikli motorlar', '/elektrikli'], ['sisme-bot', 'Şişme botlar'])}
          </div>
        </div>
        <figure className="am-spot">
          <Photo f="yankoy-elite" w={[800, 1200]} width="1200" height="600" sizes="(max-width: 1180px) 100vw, 66vw" alt="Highfield şişme botta ePropulsion eLite elektrikli motorla ilerleyen iki kişi" />
          <figcaption>Fotoğrafta <a href="/kategori/deniz-motoru/elektrikli">ePropulsion eLite motor</a> ve <a href="/kategori/sisme-bot">Highfield bot</a>.</figcaption>
        </figure>
        {yankoy?.length > 0 && <ul className="am-rows">{yankoy.map((p) => <ProductTile key={p.id} p={p} row />)}</ul>}
      </div></section>

      <section className="am-day" id="aksam"><div className="pk-wrap am-12">
        <figure className="am-wide"><Photo f="aksam" w={[1000]} width="1000" height="667" alt="Gün batımında demirli Highfield botta oturan arkadaşlar" /></figure>
        <figure className="am-tall"><Photo f="aksam-2" w={[800, 1700]} width="1700" height="1133" sizes="(max-width: 760px) 125vw, 60vw" alt="Yan yana demirli iki bot ve önlerinde kürek sörfü tahtasında oturan kadın" /></figure>
        <div className="am-txt">
          <h2>Akşam güverteye</h2>
          <p>Demir atıldı, rüzgâr düştü. İçecekler soğuksa kimse dönmek istemez. Hava kararmadan botla koyu bir kez daha dolaşın.</p>
          {more(['tekne-kabin', 'Kabin ve mutfak'], ['sisme-bot', 'Bütün şişme botlar'])}
        </div>
        <Tiles items={aksam} />
      </div></section>

      <section className="pk-wrap am-sec" id="rota"><RouteMap names={names} /></section>

      {data.tabs.length > 0 && (
        <section className="pk-wrap am-sec" id="magaza">
          <div className="am-blog-h"><h2>Mağaza</h2><a className="am-more" href="/yeni-ve-firsatlar">Yeni gelenler ve fırsatlar</a></div>
          <Tabs tabs={data.tabs.map(({ key, title }) => ({ key, title }))} label="Ürün grupları">
            {data.tabs.map((t) => (
              <div key={t.key}>
                <ul className="am-tiles is-four">{t.items.map((p) => <ProductTile key={p.id} p={p} sizes="(max-width: 760px) 45vw, 340px" />)}</ul>
                <a className="am-more" href={t.href}>{t.all}</a>
              </div>
            ))}
          </Tabs>
        </section>
      )}

      {depts.length > 0 && (
        <section className="pk-wrap am-sec" id="kategoriler">
          <h2>Kategoriler</h2>
          {/* En çok aranan 12 kategori büyük görselle; tamamı başlıklar altında, küçük görselle, istenince açılır. Görseller tek settir (lib/kategori-gorsel.js). */}
          <ul className="am-topcats">
            {TOP_CATEGORIES.map((k) => menu.find((c) => c.slug === k)).filter(Boolean).map((c) => (
              <li key={c.slug}><a href={`/kategori/${c.slug}`}><img src={catThumb(c.slug)} srcSet={`${catThumb(c.slug)} 320w, ${catThumb(c.slug, 640)} 640w`} sizes="(max-width: 760px) 30vw, (max-width: 999px) 23vw, 230px" width="320" height="320" alt="" loading="lazy" decoding="async" /><span>{c.name.replace('/', '/\u200b')}</span><small>{nf(c.n)} ürün</small></a></li>
            ))}
          </ul>
          <details className="am-allcats">
            <summary className="am-btn is-line">Tüm kategoriler ({menu.length})</summary>
            <div className="am-cats">
              {depts.map((d) => (
                <div key={d.key}>
                  <h3>{d.name}</h3>
                  <ul>{d.items.map((c) => <li key={c.slug}><a href={`/kategori/${c.slug}`}>{catThumb(c.slug) && <img src={catThumb(c.slug)} width="56" height="56" alt="" loading="lazy" decoding="async" />}<span>{c.name.replace('/', '/\u200b')}</span></a></li>)}</ul>
                </div>
              ))}
            </div>
          </details>
        </section>
      )}

      {logos.length > 0 && (
        <section className="pk-wrap am-sec am-brands" id="markalar">
          <div className="am-blog-h"><h2>Markalar</h2><a className="am-more" href="/markalar">Bütün markalar</a></div>
          <ul>
            {logos.map((b) => <li key={b.key}><a href={`/ara?q=${encodeURIComponent(b.name)}`}><img src={`/ana/marka/${b.key}.webp`} width="220" height="100" alt={b.name} loading="lazy" decoding="async" /></a></li>)}
          </ul>
        </section>
      )}

      {setList.length > 0 && (
        <section className="pk-wrap am-blog" id="setler" aria-labelledby="am-set-b">
          <div className="am-blog-h"><h2 id="am-set-b">Hazır setler</h2><a className="am-more" href="/setler">Bütün setler</a></div>
          <SetListe setler={setList.slice(0, 4)} />
        </section>
      )}

      <section className="pk-wrap am-blog" id="araclar" aria-labelledby="am-arac-b">
        <div className="am-blog-h"><h2 id="am-arac-b">Teknenize göre hesaplayın</h2><a className="am-more" href="/teknem">Teknenizi kaydedin</a></div>
        <AracListe />
      </section>

      {posts.length > 0 && (
        <section className="pk-wrap am-blog" aria-labelledby="am-blog-b">
          <div className="am-blog-h"><h2 id="am-blog-b">Blogdan</h2><a className="am-more" href="/blog">Bütün yazılar</a></div>
          <ul className="bl-list is-home">{posts.map((p) => <BlogCard key={p.slug} post={p} img={postImage(p, blogProducts)} category={names[p.kategori]} h="h3" />)}</ul>
        </section>
      )}

      <section className="am-help"><div className="pk-wrap">
        <div>
          <h2>Hangi motor, hangi bot?</h2>
          <p>Teknenizin boyunu ve ağırlığını yazın, uygun motoru birlikte seçelim.</p>
          {seller.mobile && <a className="am-btn" href={waHref(seller.mobile, waAsk('Tekneme uygun motor'))} target="_blank" rel="noopener noreferrer">WhatsApp'tan yazın</a>}
        </div>
        <div>
          <h2>Yerinde görün</h2>
          <p>Bayraklı, İzmir'deyiz. Gelmeden önce arayın, görmek istediğiniz ürünü teyit edelim.</p>
          {seller.phone && <a className="am-more" href={telHref(seller.phone)}>{seller.phone}</a>}
        </div>
        <div>
          <h2>Parçayı bulamadınız mı?</h2>
          <p>Eski parçanın fotoğrafını ya da üstündeki kodu gönderin, karşılığını birlikte arayalım.</p>
          <a className="am-more" href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a>
        </div>
      </div></section>
    </div>
  );
}
