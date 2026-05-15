'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getShipWorldPosition, usePilotRefs } from './pilot-context';
import type { PilotAsteroidQueryApi } from '@/lib/pilot-asteroid-query';

const BEAM_COLOR = '#5dff8a';
const _target = new THREE.Vector3();
const _muzzle = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _linePoints = [new THREE.Vector3(), new THREE.Vector3()];

export default function MiningBeam({
  queryApiRef,
}: {
  queryApiRef: React.MutableRefObject<PilotAsteroidQueryApi | null>;
}) {
  const lineRef = useRef<THREE.Line>(null);
  const { refs } = usePilotRefs();

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry().setFromPoints(_linePoints);
    return geo;
  }, []);

  useFrame((state) => {
    const line = lineRef.current;
    if (!line) return;

    const mining = refs.current.mining;
    const api = queryApiRef.current;
    const active = mining?.active && api;

    line.visible = !!active;
    if (!active || !mining) return;

    api.getWorldPosition(mining.target, _target);
    getShipWorldPosition(refs, _muzzle);

    _dir.subVectors(_target, _muzzle);
    const len = _dir.length();
    if (len < 0.05) {
      line.visible = false;
      return;
    }

    _dir.multiplyScalar(1 / len);
    _linePoints[0].copy(_muzzle).addScaledVector(_dir, 0.25);
    _linePoints[1].copy(_target);

    geometry.setFromPoints(_linePoints);
    geometry.attributes.position.needsUpdate = true;

    const mat = line.material as THREE.LineBasicMaterial;
    mat.opacity = 0.65 + Math.sin(state.clock.elapsedTime * 16) * 0.25;
  }, 3);

  return (
    <line ref={lineRef} geometry={geometry} visible={false}>
      <lineBasicMaterial
        color={BEAM_COLOR}
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
        linewidth={2}
      />
    </line>
  );
}
