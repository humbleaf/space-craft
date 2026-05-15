'use client';

import { useMemo, useRef, useLayoutEffect, useCallback, useEffect } from 'react';
import * as THREE from 'three';
import {
  generateAsteroidBelt,
  asteroidWorldPosition,
  type AsteroidInstance,
} from '@/lib/pilot-scene-builder';

const _pos = new THREE.Vector3();

export type AsteroidFieldApi = {
  getAsteroids: () => AsteroidInstance[];
  getWorldPosition: (index: number, out?: THREE.Vector3) => THREE.Vector3;
  findNearest: (point: THREE.Vector3, maxRange: number) => { index: number; distance: number } | null;
};

export default function AsteroidField({
  seed,
  sunCenter,
  apiRef,
}: {
  seed: number;
  sunCenter: THREE.Vector3;
  apiRef?: React.MutableRefObject<AsteroidFieldApi | null>;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const sunRef = useRef(sunCenter);
  sunRef.current = sunCenter;

  const asteroids = useMemo(() => generateAsteroidBelt(seed), [seed]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const getWorldPosition = useCallback(
    (index: number, out = new THREE.Vector3()) =>
      asteroidWorldPosition(sunRef.current, asteroids[index], 0, out),
    [asteroids]
  );

  const findNearest = useCallback(
    (point: THREE.Vector3, maxRange: number) => {
      let best: { index: number; distance: number } | null = null;
      for (let i = 0; i < asteroids.length; i++) {
        const d = point.distanceTo(getWorldPosition(i, _pos));
        if (d > maxRange) continue;
        if (!best || d < best.distance) best = { index: i, distance: d };
      }
      return best;
    },
    [asteroids, getWorldPosition]
  );

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      getAsteroids: () => asteroids,
      getWorldPosition,
      findNearest,
    };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, asteroids, getWorldPosition, findNearest]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    asteroids.forEach((a, i) => {
      asteroidWorldPosition(sunRef.current, a, 0, _pos);
      dummy.position.copy(_pos);
      dummy.rotation.set(...a.rotation);
      dummy.scale.setScalar(a.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [asteroids, dummy, sunCenter]);

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, asteroids.length]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#6b7280" roughness={0.85} metalness={0.25} flatShading />
    </instancedMesh>
  );
}

export function useAsteroidBelt(seed: number) {
  return useMemo(() => generateAsteroidBelt(seed), [seed]);
}
