'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  useShipModel,
  cloneShipModel,
  applyShipHullMaterial,
  HULL_COLOR,
  MODEL_CORRECTION_QUATERNION,
  ENGINE_OFFSET_LEFT,
  ENGINE_OFFSET_RIGHT,
} from '@/lib/ship-model';
import { usePilotRefs } from './pilot-context';
import IonTrails from './IonTrail';

const LIFT_GLOW_COLOR = new THREE.Color('#88eeff');
const ENGINE_GLOW_COOL = new THREE.Color('#4dd4ff');
const ENGINE_GLOW_HOT = new THREE.Color('#ff8844');

export default function PlayerShip() {
  const { refs, shipGroupRef } = usePilotRefs();
  const effectsRef = useRef<THREE.Group>(null);
  const engineGlowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const liftGlowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const { scene, failed } = useShipModel();
  const cloned = useMemo(() => (scene ? cloneShipModel(scene) : null), [scene]);

  useEffect(() => {
    if (cloned) {
      applyShipHullMaterial(cloned, {
        accentColor: '#3d5a68',
        variant: 'pilot',
      });
    }
  }, [cloned]);

  // Runs after PilotControls physics (render priority 1)
  useFrame(() => {
    const effects = effectsRef.current;
    if (!effects) return;

    const { physics: p } = refs.current;
    const boosting = p.boosting;
    const enginePower = p.enginePower;
    const liftPower = p.liftPower;

    const engineColor = boosting ? ENGINE_GLOW_HOT : ENGINE_GLOW_COOL;
    const engineIntensity = 0.55 + enginePower * (boosting ? 1.35 : 0.85);
    const engineScale = 0.07 + enginePower * 0.06;

    for (const mesh of engineGlowRefs.current) {
      if (!mesh) continue;
      mesh.scale.setScalar(engineScale);
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.color.copy(engineColor);
      mat.emissive.copy(engineColor);
      mat.emissiveIntensity = engineIntensity;
    }

    const liftIntensity = 0.2 + liftPower * 0.45;
    const liftScale = 0.03 + liftPower * 0.05;
    liftGlowRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      mesh.scale.setScalar(liftScale);
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = liftIntensity * (i === 0 ? 1 : 0.65);
    });
  }, 1);

  return (
    <group
      ref={(node) => {
        shipGroupRef.current = node;
      }}
      scale={0.14}
    >
      <pointLight position={[4, 5, 6]} intensity={0.55} color="#b8cce8" distance={40} decay={2} />
      <pointLight position={[-5, 2, -4]} intensity={0.25} color="#607080" distance={35} decay={2} />
      <group ref={effectsRef} quaternion={MODEL_CORRECTION_QUATERNION}>
        {cloned && !failed ? (
          <primitive object={cloned} />
        ) : (
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.2, 0.4, 5]} />
            <meshStandardMaterial
              color={HULL_COLOR}
              metalness={0.88}
              roughness={0.38}
              flatShading
            />
          </mesh>
        )}

        <mesh
          ref={(m) => {
            engineGlowRefs.current[0] = m;
          }}
          position={ENGINE_OFFSET_LEFT}
        >
          <sphereGeometry args={[1, 6, 6]} />
          <meshStandardMaterial
            color={ENGINE_GLOW_COOL}
            emissive={ENGINE_GLOW_COOL}
            emissiveIntensity={0}
            toneMapped={false}
          />
        </mesh>
        <mesh
          ref={(m) => {
            engineGlowRefs.current[1] = m;
          }}
          position={ENGINE_OFFSET_RIGHT}
        >
          <sphereGeometry args={[1, 6, 6]} />
          <meshStandardMaterial
            color={ENGINE_GLOW_COOL}
            emissive={ENGINE_GLOW_COOL}
            emissiveIntensity={0}
            toneMapped={false}
          />
        </mesh>

        <mesh
          ref={(m) => {
            liftGlowRefs.current[0] = m;
          }}
          position={[0, 0.42, 0]}
        >
          <sphereGeometry args={[1, 6, 6]} />
          <meshStandardMaterial
            color={LIFT_GLOW_COLOR}
            emissive={LIFT_GLOW_COLOR}
            emissiveIntensity={0}
            toneMapped={false}
          />
        </mesh>
        <mesh
          ref={(m) => {
            liftGlowRefs.current[1] = m;
          }}
          position={[0, -0.42, 0]}
        >
          <sphereGeometry args={[1, 6, 6]} />
          <meshStandardMaterial
            color={LIFT_GLOW_COLOR}
            emissive={LIFT_GLOW_COLOR}
            emissiveIntensity={0}
            toneMapped={false}
          />
        </mesh>

        <IonTrails />
      </group>
    </group>
  );
}
