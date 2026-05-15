'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Trail } from '@react-three/drei';
import * as THREE from 'three';
import { ION_TRAIL_ORIGIN } from '@/lib/ship-model';
import { usePilotRefs } from './pilot-context';

const COOL = '#00d4ff';
const HOT = '#ffaa66';

const TRAIL_LENGTH = 23;
const CORE_LEN_BASE = 0.2;
const CORE_LEN_SCALE = 2;
const CORE_LEN_BOOST = 2.75;

/** Engine-local ion beam extending aft from the hull center. */
function IonCore() {
  const meshRef = useRef<THREE.Mesh>(null);
  const { refs } = usePilotRefs();

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const { enginePower: ep, boosting } = refs.current.physics;
    const len = CORE_LEN_BASE + ep * (boosting ? CORE_LEN_BOOST : CORE_LEN_SCALE);
    mesh.visible = ep > 0.035;
    mesh.scale.set(1, 1, len);
    mesh.position.set(
      ION_TRAIL_ORIGIN.x,
      ION_TRAIL_ORIGIN.y,
      ION_TRAIL_ORIGIN.z - len * 0.5
    );
    const mat = mesh.material as THREE.MeshBasicMaterial;
    mat.color.set(boosting ? HOT : COOL);
    mat.opacity = 0.15 + ep * 0.7;
  });

  return (
    <mesh ref={meshRef} rotation={[Math.PI / 2, 0, 0]} visible={false}>
      <cylinderGeometry args={[0.17, 0.04, 1, 6]} />
      <meshBasicMaterial
        color={COOL}
        transparent
        opacity={0}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Motion-blur trail (drei); always mounted — never toggled for stability. */
function IonTrailStream() {
  const anchorRef = useRef<THREE.Mesh>(null);
  const { refs } = usePilotRefs();

  useFrame(() => {
    const mesh = anchorRef.current;
    if (!mesh) return;
    mesh.visible = refs.current.physics.enginePower > 0.04;
  });

  return (
    <Trail
      width={0.34}
      length={TRAIL_LENGTH}
      color={COOL}
      attenuation={(t) => t * t}
      decay={0.9}
    >
      <mesh ref={anchorRef} position={ION_TRAIL_ORIGIN} visible={false}>
        <boxGeometry args={[0.02, 0.02, 0.02]} />
      </mesh>
    </Trail>
  );
}

export default function IonTrails() {
  return (
    <>
      <IonCore />
      <IonTrailStream />
    </>
  );
}
