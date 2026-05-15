'use client';

import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { MINING_RANGE, pilotWorldToLocal } from '@/lib/pilot-scene-builder';
import { useGameStore } from '@/lib/store';
import { usePilotRefs, getShipWorldPosition } from './pilot-context';
import type { PilotAsteroidQueryApi } from '@/lib/pilot-asteroid-query';
import MiningBeam from './MiningBeam';

const MINING_DURATION = 5;
const _targetPos = new THREE.Vector3();
const _toTarget = new THREE.Vector3();
const _aimQuat = new THREE.Quaternion();
const _shipForward = new THREE.Vector3(0, 0, -1);

function asteroidLabel(target: { kind: string; index: number }): string {
  return target.kind === 'companion'
    ? `Orbital rock #${target.index + 1}`
    : `Asteroid #${target.index + 1}`;
}

export default function PilotMining({
  queryApiRef,
}: {
  queryApiRef: React.MutableRefObject<PilotAsteroidQueryApi | null>;
}) {
  const { refs, bumpHud } = usePilotRefs();
  const addToast = useGameStore((s) => s.addToast);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'KeyM' || refs.current.paused) return;
      e.preventDefault();
      const mining = refs.current.mining;
      if (mining?.active) {
        refs.current.mining = null;
        refs.current.velocityDampen = false;
        bumpHud();
        addToast('Mining stopped', 'info');
        return;
      }
      const candidate = refs.current.miningCandidate;
      if (!candidate) return;
      refs.current.waypoint = null;
      refs.current.waypointWorld = null;
      refs.current.mining = { active: true, target: candidate, progress: 0 };
      refs.current.velocityDampen = true;
      bumpHud();
      addToast('Mining laser engaged', 'info');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [refs, bumpHud, addToast]);

  useFrame((_, dt) => {
    const api = queryApiRef.current;
    const shipPos = getShipWorldPosition(refs);

    if (!api) {
      refs.current.miningCandidate = null;
      return;
    }

    const nearest = api.findNearest(shipPos, MINING_RANGE);
    refs.current.miningCandidate = nearest?.target ?? null;

    const mining = refs.current.mining;
    if (!mining?.active) {
      refs.current.velocityDampen = false;
      if (nearest) {
        refs.current.targetInfo = {
          type: 'asteroid',
          name: asteroidLabel(nearest.target),
          distance: nearest.distance,
        };
      } else if (refs.current.targetInfo?.type === 'asteroid') {
        refs.current.targetInfo = null;
      }
      return;
    }

    api.getWorldPosition(mining.target, _targetPos);
    const dist = shipPos.distanceTo(_targetPos);

    if (dist > MINING_RANGE * 1.35) {
      refs.current.mining = null;
      refs.current.velocityDampen = false;
      addToast('Mining aborted — out of range', 'warning');
      bumpHud();
      return;
    }

    refs.current.targetInfo = {
      type: 'asteroid',
      name: `Mining (${Math.round(mining.progress * 100)}%)`,
      distance: dist,
    };

    const { physics } = refs.current;
    physics.velocity.multiplyScalar(Math.max(0, 1 - dt * 4));
    physics.throttle *= Math.max(0, 1 - dt * 2);

    const frame = refs.current.planetFrame;
    if (frame) {
      pilotWorldToLocal(_targetPos, frame, _toTarget);
      _toTarget.sub(physics.position);
    } else {
      _toTarget.subVectors(_targetPos, physics.position);
    }
    if (_toTarget.lengthSq() > 0.01) {
      _toTarget.normalize();
      _aimQuat.setFromUnitVectors(_shipForward, _toTarget);
      const t = 1 - Math.exp(-10 * dt);
      physics.quaternion.slerp(_aimQuat, t);
    }

    mining.progress += dt / MINING_DURATION;
    if (mining.progress >= 1) {
      refs.current.mining = null;
      refs.current.velocityDampen = false;
      addToast('Mining complete — +24 minerals (cargo pending)', 'success');
      bumpHud();
    }
  }, 2);

  return <MiningBeam queryApiRef={queryApiRef} />;
}
