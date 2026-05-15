'use client';

import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  MINING_RANGE,
  applyAsteroidMiningOrbit,
  pilotWorldToLocal,
  reanchorPlanetOrbitLock,
} from '@/lib/pilot-scene-builder';
import { stopPilotMiningMotion } from '@/lib/pilot-physics';
import { useGameStore } from '@/lib/store';
import { usePilotRefs, getShipWorldPosition } from './pilot-context';
import type { MiningAsteroidRef } from '@/lib/pilot-scene-builder';
import type { PilotAsteroidQueryApi } from '@/lib/pilot-asteroid-query';
import type { PilotRefs } from './pilot-context';
import MiningBeam from './MiningBeam';

const MINING_DURATION = 5;
const _targetPos = new THREE.Vector3();
const _targetLocal = new THREE.Vector3();
const _shipWorld = new THREE.Vector3();
const _aimDir = new THREE.Vector3();
const _aimQuat = new THREE.Quaternion();
const _shipForward = new THREE.Vector3(0, 0, -1);

function asteroidLabel(target: { kind: string; index: number }): string {
  return target.kind === 'companion'
    ? `Orbital rock #${target.index + 1}`
    : `Asteroid #${target.index + 1}`;
}

function targetToLocal(
  world: THREE.Vector3,
  frame: { worldCenter: THREE.Vector3 } | null,
  out: THREE.Vector3
): THREE.Vector3 {
  if (frame) return pilotWorldToLocal(world, frame, out);
  return out.copy(world);
}

/** Single source of truth: world-space distance from ship to asteroid. */
function measureAsteroidDistance(
  api: PilotAsteroidQueryApi,
  refs: { current: PilotRefs },
  target: MiningAsteroidRef
): number {
  api.getWorldPosition(target, _targetPos);
  getShipWorldPosition(refs, _shipWorld);
  return _shipWorld.distanceTo(_targetPos);
}

export default function PilotMining({
  queryApiRef,
}: {
  queryApiRef: React.MutableRefObject<PilotAsteroidQueryApi | null>;
}) {
  const { refs, bumpHud, shipGroupRef } = usePilotRefs();
  const addToast = useGameStore((s) => s.addToast);

  const endMining = (toast?: { msg: string; type: 'info' | 'success' | 'warning' }) => {
    const { physics, planetFrame } = refs.current;
    stopPilotMiningMotion(physics);
    if (planetFrame) {
      reanchorPlanetOrbitLock(physics.position, planetFrame);
    }
    refs.current.mining = null;
    refs.current.velocityDampen = false;
    bumpHud();
    if (toast) addToast(toast.msg, toast.type);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'KeyM' || refs.current.paused) return;
      e.preventDefault();
      const mining = refs.current.mining;
      if (mining?.active) {
        endMining({ msg: 'Mining stopped', type: 'info' });
        return;
      }
      const candidate = refs.current.miningCandidate;
      const api = queryApiRef.current;
      if (!candidate || !api) return;

      api.getWorldPosition(candidate, _targetPos);
      const { physics, planetFrame } = refs.current;
      targetToLocal(_targetPos, planetFrame, _targetLocal);

      const dx = physics.position.x - _targetLocal.x;
      const dz = physics.position.z - _targetLocal.z;
      const horiz = Math.hypot(dx, dz);
      const orbitAngle = Math.atan2(dz, dx);
      const engageDist = measureAsteroidDistance(api, refs, candidate);
      const standoffRadius = THREE.MathUtils.clamp(
        engageDist,
        3.5,
        MINING_RANGE - 1.5
      );
      const verticalOffset = physics.position.y - _targetLocal.y;

      physics.throttle = Math.min(1, Math.max(physics.throttle, 0.28));
      physics.enginePower = Math.max(physics.enginePower, 0.32);
      _shipForward.set(0, 0, -1).applyQuaternion(physics.quaternion);
      physics.velocity.addScaledVector(_shipForward, 1.2);

      refs.current.waypoint = null;
      refs.current.waypointWorld = null;
      refs.current.mining = {
        active: true,
        target: candidate,
        progress: 0,
        orbitAngle,
        standoffRadius,
        verticalOffset,
      };
      refs.current.velocityDampen = true;
      refs.current.targetInfo = {
        type: 'asteroid',
        name: 'Mining (0%)',
        distance: engageDist,
      };
      bumpHud();
      addToast('Mining laser engaged', 'info');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [refs, bumpHud, addToast, queryApiRef]);

  useFrame((_, dt) => {
    const api = queryApiRef.current;
    if (!api) {
      refs.current.miningCandidate = null;
      return;
    }

    getShipWorldPosition(refs, _shipWorld);
    const nearest = api.findNearest(_shipWorld, MINING_RANGE);
    refs.current.miningCandidate = nearest?.target ?? null;

    const mining = refs.current.mining;
    if (!mining?.active) {
      refs.current.velocityDampen = false;
      if (nearest) {
        const d = measureAsteroidDistance(api, refs, nearest.target);
        refs.current.targetInfo = {
          type: 'asteroid',
          name: asteroidLabel(nearest.target),
          distance: d,
        };
      } else if (refs.current.targetInfo?.type === 'asteroid') {
        refs.current.targetInfo = null;
      }
      return;
    }

    if (measureAsteroidDistance(api, refs, mining.target) > MINING_RANGE * 1.35) {
      endMining({ msg: 'Mining aborted — out of range', type: 'warning' });
      return;
    }

    const { physics, planetFrame } = refs.current;
    api.getWorldPosition(mining.target, _targetPos);
    targetToLocal(_targetPos, planetFrame, _targetLocal);

    mining.orbitAngle = applyAsteroidMiningOrbit(
      physics.position,
      physics.velocity,
      _targetLocal,
      mining.orbitAngle,
      mining.standoffRadius,
      mining.verticalOffset,
      dt,
      _aimDir
    );

    physics.throttle = Math.min(1, Math.max(physics.throttle, 0.18));
    physics.enginePower = Math.max(physics.enginePower, 0.22 + mining.progress * 0.15);

    _aimQuat.setFromUnitVectors(_shipForward, _aimDir);
    const aimT = 1 - Math.exp(-14 * dt);
    physics.quaternion.slerp(_aimQuat, aimT);
    physics.quaternion.normalize();

    const ship = shipGroupRef.current;
    if (ship) {
      if (planetFrame) {
        ship.position.copy(physics.position);
      } else {
        getShipWorldPosition(refs, _shipWorld);
        ship.position.copy(_shipWorld);
      }
      ship.quaternion.copy(physics.quaternion);
      ship.updateMatrixWorld(true);
    }

    const dist = measureAsteroidDistance(api, refs, mining.target);
    refs.current.targetInfo = {
      type: 'asteroid',
      name: `Mining (${Math.round(mining.progress * 100)}%)`,
      distance: dist,
    };

    mining.progress += dt / MINING_DURATION;
    if (mining.progress >= 1) {
      endMining({ msg: 'Mining complete — +24 minerals (cargo pending)', type: 'success' });
    }
  }, 2);

  return <MiningBeam queryApiRef={queryApiRef} />;
}
