'use client';

import { useMemo, useRef, useLayoutEffect, useCallback, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  generatePlanetCompanionAsteroids,
  companionLocalPosition,
  type CompanionAsteroidInstance,
  type CompanionSpawnAnchor,
} from '@/lib/pilot-scene-builder';

const _local = new THREE.Vector3();
const _world = new THREE.Vector3();

import type { CompanionAsteroidApi } from '@/lib/pilot-asteroid-query';

export type { CompanionAsteroidApi };

export default function PlanetCompanionAsteroids({
  planetIndex,
  seed,
  planetRef,
  apiRef,
  spawnAnchor,
}: {
  planetIndex: number;
  seed: number;
  planetRef: React.RefObject<THREE.Group | null>;
  apiRef?: React.MutableRefObject<CompanionAsteroidApi | null>;
  /** When set, rocks orbit beside the pilot spawn ring for easy mining tests. */
  spawnAnchor?: CompanionSpawnAnchor;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const asteroids = useMemo(
    () => generatePlanetCompanionAsteroids(seed, planetIndex, 12, spawnAnchor),
    [seed, planetIndex, spawnAnchor]
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const timeRef = useRef(0);

  const getWorldPosition = useCallback(
    (subIndex: number, out = new THREE.Vector3()) => {
      const planet = planetRef.current;
      companionLocalPosition(asteroids[subIndex], timeRef.current, _local);
      if (planet) {
        out.copy(_local).applyMatrix4(planet.matrixWorld);
      } else {
        out.copy(_local);
      }
      return out;
    },
    [asteroids, planetRef]
  );

  const findNearest = useCallback(
    (point: THREE.Vector3, maxRange: number) => {
      let best: { planetIndex: number; index: number; distance: number } | null = null;
      for (let i = 0; i < asteroids.length; i++) {
        const d = point.distanceTo(getWorldPosition(i, _world));
        if (d > maxRange) continue;
        if (!best || d < best.distance) {
          best = { planetIndex, index: i, distance: d };
        }
      }
      return best;
    },
    [asteroids, getWorldPosition, planetIndex]
  );

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = { planetIndex, getWorldPosition, findNearest };
    return () => {
      apiRef.current = null;
    };
  }, [apiRef, planetIndex, getWorldPosition, findNearest]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    asteroids.forEach((a, i) => {
      companionLocalPosition(a, 0, _local);
      dummy.position.copy(_local);
      dummy.rotation.set(...a.rotation);
      dummy.scale.setScalar(a.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [asteroids, dummy]);

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    timeRef.current = state.clock.elapsedTime;

    for (let i = 0; i < asteroids.length; i++) {
      const a = asteroids[i];
      companionLocalPosition(a, timeRef.current, _local);
      dummy.position.copy(_local);
      dummy.rotation.set(
        a.rotation[0] + timeRef.current * a.spin[0],
        a.rotation[1] + timeRef.current * a.spin[1],
        a.rotation[2] + timeRef.current * a.spin[2]
      );
      dummy.scale.setScalar(a.scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, asteroids.length]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#8b7355" roughness={0.9} metalness={0.2} flatShading />
    </instancedMesh>
  );
}
