import * as THREE from 'three';
import type { MiningAsteroidRef } from '@/lib/pilot-scene-builder';

export type AsteroidFieldApi = {
  getWorldPosition: (index: number, out?: THREE.Vector3) => THREE.Vector3;
  findNearest: (point: THREE.Vector3, maxRange: number) => { index: number; distance: number } | null;
};

export type CompanionAsteroidApi = {
  planetIndex: number;
  getWorldPosition: (subIndex: number, out?: THREE.Vector3) => THREE.Vector3;
  findNearest: (
    point: THREE.Vector3,
    maxRange: number
  ) => { planetIndex: number; index: number; distance: number } | null;
};

export interface PilotAsteroidQueryApi {
  findNearest: (
    point: THREE.Vector3,
    maxRange: number
  ) => { target: MiningAsteroidRef; distance: number } | null;
  getWorldPosition: (target: MiningAsteroidRef, out?: THREE.Vector3) => THREE.Vector3;
}

export function createPilotAsteroidQueryApi(
  beltRef: React.MutableRefObject<AsteroidFieldApi | null>,
  companionRef: React.MutableRefObject<CompanionAsteroidApi | null>
): PilotAsteroidQueryApi {
  const _out = new THREE.Vector3();

  return {
    findNearest(point, maxRange) {
      let best: { target: MiningAsteroidRef; distance: number } | null = null;

      const belt = beltRef.current;
      if (belt) {
        const hit = belt.findNearest(point, maxRange);
        if (hit) {
          best = { target: { kind: 'belt', index: hit.index }, distance: hit.distance };
        }
      }

      const companion = companionRef.current;
      if (companion) {
        const hit = companion.findNearest(point, maxRange);
        if (hit && (!best || hit.distance < best.distance)) {
          best = {
            target: { kind: 'companion', planetIndex: hit.planetIndex, index: hit.index },
            distance: hit.distance,
          };
        }
      }

      return best;
    },

    getWorldPosition(target, out = _out) {
      if (target.kind === 'belt') {
        const belt = beltRef.current;
        if (!belt) return out.set(0, 0, 0);
        return belt.getWorldPosition(target.index, out);
      }
      const companion = companionRef.current;
      if (!companion) return out.set(0, 0, 0);
      return companion.getWorldPosition(target.index, out);
    },
  };
}
