import { ICONS, specIconFor } from '@/lib/spec-icons.js';

export { specIconFor };

function Shapes({ i }) {
  return (
    <>
      {i.d && <path d={i.d} />}
      {i.a && <path d={i.a} stroke="#E07A3F" />}
      {i.t && <text x="12" y="17.5" textAnchor="middle" fontSize="7.5" fontWeight="800" fontFamily="Arial,sans-serif" fill="#A8481A" stroke="none">{i.t}</text>}
    </>
  );
}

/**
 * Özellik simgesi: <SpecIcon name={specIconFor('Ağırlık')} />. Süs öğesidir (aria-hidden); anlam yanındaki özellik adındadır.
 * sprite: çizim sayfadaki <SpecSprite /> kümesinden alınır; çok simgeli listelerde HTML'i küçültür.
 */
export function SpecIcon({ name = 'genel', size = 32, sprite = false, className = 'spec-ico' }) {
  const key = Object.hasOwn(ICONS, name) ? name : 'genel';
  if (sprite) return <svg className={className} aria-hidden="true"><use href={`#oz-${key}`} /></svg>;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><Shapes i={ICONS[key]} /></svg>
  );
}

/** Sayfada bir kez basılan simge kümesi; names: kullanılan simgeler. */
export function SpecSprite({ names }) {
  const list = [...new Set(names)].filter((n) => Object.hasOwn(ICONS, n));
  if (!list.length) return null;
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      {list.map((n) => (
        <symbol key={n} id={`oz-${n}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><Shapes i={ICONS[n]} /></symbol>
      ))}
    </svg>
  );
}
export default SpecIcon;
