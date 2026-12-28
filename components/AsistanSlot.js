'use client';
import { lazy, Suspense } from 'react';

// Asistan düğmesinin yükleyicisi: düğme kodu (components/AsistanLauncher.js) ayrı pakettir ve yalnız asistan açıkken (ASISTAN=1) bu bileşen
// çizildiğinde iner. Kapalıyken (varsayılan) sayfaya yalnız bu birkaç satırlık yükleyici gelir; Asistan kodu inmez. (React.lazy:
// next/dynamic'in çalışma zamanı kodu düzen paketine eklenmesin.)
const AsistanLauncher = lazy(() => import('./AsistanLauncher.js'));

export default function AsistanSlot({ cfg }) {
  return (
    <Suspense fallback={null}>
      <AsistanLauncher cfg={cfg} />
    </Suspense>
  );
}
