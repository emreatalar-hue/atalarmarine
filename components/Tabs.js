'use client';
import { useRef, useState } from 'react';

/** Sekmeler (WAI-ARIA tabs): tabs [{ key, title }], children sırayla paneller. Panellerin tümü HTML'dedir. */
export default function Tabs({ tabs, label, children }) {
  const [on, setOn] = useState(0);
  const refs = useRef([]);
  const go = (i) => {
    const n = (i + tabs.length) % tabs.length;
    setOn(n);
    refs.current[n]?.focus();
  };
  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') (e.preventDefault(), go(on + 1));
    else if (e.key === 'ArrowLeft') (e.preventDefault(), go(on - 1));
    else if (e.key === 'Home') (e.preventDefault(), go(0));
    else if (e.key === 'End') (e.preventDefault(), go(tabs.length - 1));
  };
  return (
    <>
      <div className="am-tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {tabs.map((t, i) => (
          <button key={t.key} type="button" role="tab" id={`am-tab-${t.key}`} aria-controls={`am-panel-${t.key}`} aria-selected={i === on} tabIndex={i === on ? 0 : -1} ref={(el) => { refs.current[i] = el; }} onClick={() => setOn(i)}>{t.title}</button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.key} role="tabpanel" id={`am-panel-${t.key}`} aria-labelledby={`am-tab-${t.key}`} hidden={i !== on}>{children[i]}</div>
      ))}
    </>
  );
}
