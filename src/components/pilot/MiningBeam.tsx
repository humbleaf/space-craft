'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePilotRefs, getShipWorldPosition } from './pilot-context';
import type { PilotAsteroidQueryApi } from '@/lib/pilot-asteroid-query';

const BEAM_COLOR = '#66eeff';
const _target = new THREE.Vector3();
const _muzzle = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _up = new THREE.Vector3(0, 1, 0);

export default function MiningBeam({
  queryApiRef,
}: {
  queryApiRef: React.MutableRefObject<PilotAsteroidQueryApi | null>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { refs, shipGroupRef } = usePilotRefs();

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const mining = refs.current.mining;
    const api = queryApiRef.current;
    const active = mining?.active && api;

    mesh.visible = !!active;
    if (!active || !mining) return;

    api.getWorldPosition(mining.target, _target);
    const ship = shipGroupRef.current;
    if (ship) {
      _muzzle.set(0, 0, 0.35).applyMatrix4(ship.matrixWorld);
    } else {
      getShipWorldPosition(refs, _muzzle);
    }

    _dir.subVectors(_target, _muzzle);
    const len = _dir.length();
    if (len < 0.01) {
      mesh.visible = false;
      return;
    }

    _mid.copy(_muzzle).addScaledVector(_dir, 0.5);
    mesh.position.copy(_mid);
    mesh.scale.set(0.12, 0.12, len);
    _quat.setFromUnitVectors(_up, _dir.normalize());
    mesh.quaternion.copy(_quat);

    const mat = mesh.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.55 + Math.sin(state.clock.elapsedTime * 14) * 0.25;
  }, 3);

  return (
    <mesh ref={meshRef} visible={false}>
      <cylinderGeometry args={[1, 1, 1, 8]} />
      <meshBasicMaterial
        color={BEAM_COLOR}
        transparent
        opacity={0.7}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}
