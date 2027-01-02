// "Teknem" kaydı (/teknem): misafirde tarayıcıda, üyede hesapta (lib/saved-info.js) durur. Saf modül.
import { GOVDE, sayi } from './arac-hesap.js';

export const TEKNEM_KEY = 'am_teknem_v1';
export const MOTOR = ['Honda', 'Mercury', 'MerCruiser', 'Parsun', 'Suzuki', 'Tohatsu', 'Vetus', 'Volvo Penta', 'Yamaha', 'Yanmar', 'ePropulsion', 'Minn Kota'];
export const ZINCIR = ['6', '7', '8', '10', '12', '13', '14'];
// [en az, en çok] (m)
export const SINIR = { boy: [2, 30], en: [0.8, 12], suhatti: [2, 30], cekim: [0.1, 5] };

/** Formdaki ya da tarayıcıdaki kayıttan geçerli tekne; boy yoksa null. Sınır dışı alan atılır. */
export function temizle(x) {
  if (!x || typeof x !== 'object') return null;
  const o = { ad: String(x.ad ?? '').replace(/\s+/g, ' ').trim().slice(0, 40), tip: Object.hasOwn(GOVDE, x.tip) ? x.tip : 'motorlu', motor: MOTOR.includes(x.motor) ? x.motor : '', volt: x.volt === '24' ? '24' : '12', zincir: ZINCIR.includes(String(x.zincir)) ? String(x.zincir) : '' };
  for (const [k, [min, max]] of Object.entries(SINIR)) o[k] = sayi(typeof x[k] === 'number' ? String(x[k]).replace('.', ',') : x[k], min, max);
  if (o.tip === 'motorlu') o.suhatti = null;
  return o.boy ? o : null;
}
/** Doldurulmuş ama sınır dışı ya da sayı olmayan alanlar. */
export const hatalar = (x) => Object.entries(SINIR).filter(([k, [min, max]]) => String(x[k] ?? '').trim() !== '' && sayi(x[k], min, max) === null && !(k === 'suhatti' && x.tip === 'motorlu')).map(([k]) => k);
