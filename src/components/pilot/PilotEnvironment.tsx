'use client';

import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { useMemo } from 'react';
import { getSunLocalPosition } from '@/lib/pilot-scene-builder';
import type { StarSystem } from '@/lib/types';

export default function PilotEnvironment({
  hostSystem,
  localOrigin,
}: {
  hostSystem: StarSystem | null;
  localOrigin: { x: number; y: number; z: number };
}) {
  const sunPos = useMemo(
    () => getSunLocalPosition(hostSystem, localOrigin),
    [hostSystem, localOrigin]
  );

  const sunColor = hostSystem?.color ?? '#ffcc66';

  return (
    <>
      <color attach="background" args={['#050810']} />
      <fog attach="fog" args={['#0a0f1f', 800, 48000]} />
      <ambientLight intensity={0.35} color="#8a9bb0" />
      <hemisphereLight args={['#a8bdd4', '#1a2030', 0.45]} />
      <directionalLight position={sunPos.toArray()} intensity={1.8} color={sunColor} />
      <pointLight position={sunPos.toArray()} intensity={2} distance={40000} color={sunColor} decay={2} />
      <Stars radius={120} depth={40} count={4000} factor={5} saturation={0} fade speed={0.5} />
      <Stars radius={280} depth={60} count={2500} factor={3} saturation={0.1} fade speed={0.3} />
      <Stars radius={800} depth={100} count={1500} factor={2} saturation={0} fade speed={0.1} />
      <mesh position={sunPos.toArray()}>
        <sphereGeometry args={[140, 40, 40]} />
        <meshStandardMaterial
          color={sunColor}
          emissive={new THREE.Color(sunColor)}
          emissiveIntensity={3}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
