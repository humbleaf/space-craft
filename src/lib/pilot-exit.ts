import * as THREE from 'three';
import { eulerFromQuaternion, type PilotPhysicsState } from './pilot-physics';
import type { PilotExitSnapshot } from './types';
import { getShipWorldPosition, type PilotPlanetFrame } from './pilot-scene-builder';

export interface PilotRefsLike {
  physics: PilotPhysicsState;
  planetFrame: PilotPlanetFrame | null;
}

export function getPilotExitSnapshot(refs: { current: PilotRefsLike }): PilotExitSnapshot {
  const world = getShipWorldPosition(refs.current.physics.position, refs.current.planetFrame);
  return {
    localPosition: [world.x, world.y, world.z],
    rotation: eulerFromQuaternion(refs.current.physics.quaternion),
  };
}
