// Vitrin grupları ve kısa kategori yazıları. Uzun, karşılaştırmalı kategori içerikleri data/kategori/*.json dosyalarındadır (lib/category-content.js).
import { MARINE, marineGroupText } from './marintek-cats.js';

const BASE = [
  { slug: 'su-alti-scooter', name: 'Su Altı Scooter', text: ['Sublue, Suex ve Asiwo su altı scooterları ile yüzme destekleyicileri, yedek bataryaları ve aksesuarları.'] },
  { slug: 'deniz-motoru', name: 'Deniz Motorları', text: ['Benzinli ve elektrikli dıştan takma deniz motorları, trolling motorlar, bataryalar ve şarj cihazları.'] },
  { slug: 'sisme-bot', name: 'Şişme Botlar', text: ['Ahşap, alüminyum ve şişme tabanlı botlar ile bot ekipmanları.'] },
  { slug: 'aku-gunes-enerjisi', name: 'Akü ve Güneş Enerjisi', text: ['Lityum, jel ve AGM aküler, güneş panelleri, invertörler, şarj kontrol cihazları ve solar pompalar.'] },
];

export default [...BASE, ...MARINE.groups.map((g) => ({ slug: g.slug, name: g.name, text: marineGroupText(g) }))];
