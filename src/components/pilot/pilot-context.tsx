'use client';

import { createContext, useContext, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  createPilotPhysicsState,
  getPilotForwardSpeed,
  type PilotPhysicsState,
} from '@/lib/pilot-physics';
import type { MiningAsteroidRef, PilotPlanetFrame } from '@/lib/pilot-scene-builder';
import { getShipWorldPosition as shipWorldFromLocal } from '@/lib/pilot-scene-builder';

export interface PilotTargetInfo {
  type: 'planet' | 'ship' | 'asteroid' | 'void';
  name: string;
  distance: number;
}

export interface PilotMiningState {
  active: boolean;
  target: MiningAsteroidRef;
  progress: number;
}

export interface PilotRefs {
  physics: PilotPhysicsState;
  planetFrame: PilotPlanetFrame | null;
  waypoint: THREE.Vector3 | null;
  /** World-space waypoint when using planet-local physics. */
  waypointWorld: THREE.Vector3 | null;
  reticleWorld: THREE.Vector3;
  paused: boolean;
  targetInfo: PilotTargetInfo | null;
  keys: Record<string, boolean>;
  mining: PilotMiningState | null;
  miningCandidate: MiningAsteroidRef | null;
  velocityDampen: boolean;
}

const _worldScratch = new THREE.Vector3();

export function getShipWorldPosition(
  refs: { current: PilotRefs },
  out = _worldScratch
): THREE.Vector3 {
  const { physics, planetFrame } = refs.current;
  return shipWorldFromLocal(physics.position, planetFrame, out);
}

function createPlanetFrameFromSession(session: {
  homePlanetWorld: [number, number, number];
  orbitRadius: number;
  orbitAltitude: number;
}): PilotPlanetFrame {
  return {
    worldCenter: new THREE.Vector3(...session.homePlanetWorld),
    orbitRadius: session.orbitRadius,
    orbitAltitude: session.orbitAltitude,
  };
}

function createInitialRefs(
  spawnLocal: [number, number, number],
  session: {
    homePlanetWorld: [number, number, number];
    orbitRadius: number;
    orbitAltitude: number;
  }
): PilotRefs {
  return {
    physics: createPilotPhysicsState(new THREE.Vector3(...spawnLocal)),
    planetFrame: createPlanetFrameFromSession(session),
    waypoint: null,
    waypointWorld: null,
    reticleWorld: new THREE.Vector3(0, 0, -80),
    paused: false,
    targetInfo: null,
    keys: {},
    mining: null,
    miningCandidate: null,
    velocityDampen: false,
  };
}

const PilotRefsContext = createContext<{
  refs: React.MutableRefObject<PilotRefs>;
  shipGroupRef: React.MutableRefObject<THREE.Group | null>;
  speed: number;
  bumpHud: () => void;
} | null>(null);

export function PilotRuntimeProvider({
  children,
  spawnLocal,
  planetFrame,
}: {
  children: React.ReactNode;
  spawnLocal: [number, number, number];
  planetFrame: {
    homePlanetWorld: [number, number, number];
    orbitRadius: number;
    orbitAltitude: number;
  };
}) {
  const refs = useRef<PilotRefs>(createInitialRefs(spawnLocal, planetFrame));
  const shipGroupRef = useRef<THREE.Group | null>(null);
  const [speed, setSpeed] = useState(0);
  const lastHudSpeed = useRef(0);

  const bumpHud = useCallback(() => {
    const s = getPilotForwardSpeed(refs.current.physics);
    if (Math.abs(s - lastHudSpeed.current) > 0.15) {
      lastHudSpeed.current = s;
      setSpeed(s);
    }
  }, []);

  return (
    <PilotRefsContext.Provider value={{ refs, shipGroupRef, speed, bumpHud }}>
      {children}
    </PilotRefsContext.Provider>
  );
}

export function usePilotRefs() {
  const ctx = useContext(PilotRefsContext);
  if (!ctx) throw new Error('usePilotRefs must be used within PilotRuntimeProvider');
  return ctx;
}
