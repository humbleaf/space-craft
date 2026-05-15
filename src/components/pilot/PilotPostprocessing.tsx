'use client';

import { Suspense, lazy } from 'react';

const PilotEffectsInner = lazy(() => import('./PilotEffectsInner'));

/** Post-FX loaded in a separate chunk so a failure here does not break pilot mode. */
export default function PilotPostprocessing() {
  return (
    <Suspense fallback={null}>
      <PilotEffectsInner />
    </Suspense>
  );
}
