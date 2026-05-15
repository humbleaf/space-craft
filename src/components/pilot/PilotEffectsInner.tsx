'use client';

import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

export default function PilotEffectsInner() {
  return (
    <EffectComposer>
      <Bloom luminanceThreshold={0.78} luminanceSmoothing={0.55} intensity={0.65} mipmapBlur />
      <Vignette eskil={false} offset={0.2} darkness={0.35} />
    </EffectComposer>
  );
}
