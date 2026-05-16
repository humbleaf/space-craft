'use client';

import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  tickPilotPhysics,
  pickWaypointFromScreen,
} from '@/lib/pilot-physics';
import {
  applyStablePlanetOrbitLock,
  pilotWorldToLocal,
} from '@/lib/pilot-scene-builder';
import { usePilotRefs, getShipWorldPosition } from './pilot-context';

const DRAG_PIXEL_THRESHOLD = 6;
const ORBIT_SENSITIVITY = 0.0032;

const _camDesiredPos = new THREE.Vector3();
const _camDesiredLook = new THREE.Vector3();
const _restOffset = new THREE.Vector3();
const _orbitOffset = new THREE.Vector3();
const _deltaQuat = new THREE.Quaternion();
const _shipForward = new THREE.Vector3();
const _fwdFlat = new THREE.Vector3();
const _velFlat = new THREE.Vector3();
const _aimDir = new THREE.Vector3();
const _orbitRight = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _shipWorld = new THREE.Vector3();
const _wayLocal = new THREE.Vector3();

function copyChaseRestOffset(
  out: THREE.Vector3,
  aimDir: THREE.Vector3,
  distance: number,
  height: number
) {
  out.copy(aimDir).multiplyScalar(-distance).addScaledVector(_worldUp, height);
}

function chaseZoomT(distance: number, min: number, max: number) {
  return THREE.MathUtils.clamp((distance - min) / (max - min), 0, 1);
}

function chaseHeightForDistance(distance: number, min: number, max: number, heightMax: number) {
  return THREE.MathUtils.lerp(0.35, heightMax, chaseZoomT(distance, min, max));
}

/** Scale look-at nudge with camera height so the hull stays centered at every zoom. */
function chaseLookAtLiftForDistance(
  distance: number,
  min: number,
  max: number,
  liftMax: number,
  heightMax: number
) {
  const height = chaseHeightForDistance(distance, min, max, heightMax);
  const proportionalLift = -height * 0.72;
  const t = chaseZoomT(distance, min, max);
  return THREE.MathUtils.lerp(proportionalLift, liftMax, t);
}

/** Chase camera: behind and above the ship, looking along its heading. */
const CHASE_CFG = {
  height: 5.5,
  /** Nudge look-at so the hull sits at screen center. */
  lookAtLift: -0.85,
  minDistance: 1.75,
  maxDistance: 32,
  posSmooth: 7,
  lookSmooth: 9,
  headingSmooth: 8,
  /** How fast orbit offset returns to chase after drag release or steering. */
  orbitReturn: 6,
};

export default function PilotControls({ maxSpeed }: { maxSpeed: number }) {
  const { camera, gl } = useThree();
  const { refs, shipGroupRef, bumpHud } = usePilotRefs();
  const cameraRef = useRef(camera);
  cameraRef.current = camera;

  const chase = useRef({
    pos: new THREE.Vector3(),
    look: new THREE.Vector3(),
    aimDir: new THREE.Vector3(0, 0, -1),
    initialized: false,
  });
  const chaseResetPending = useRef(true);

  /** Extra rotation applied to the chase camera offset (identity = default behind ship). */
  const orbitQuat = useRef(new THREE.Quaternion());

  const pointer = useRef({
    down: false,
    moved: false,
    orbiting: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    button: -1,
  });

  const fovTarget = useRef(70);
  const chaseDistance = useRef(14);

  useEffect(() => {
    const el = gl.domElement;

    const PILOT_KEYS = new Set([
      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyC', 'KeyZ', 'Space',
    ]);

    const onKeyDown = (e: KeyboardEvent) => {
      if (PILOT_KEYS.has(e.code)) e.preventDefault();
      refs.current.keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      refs.current.keys[e.code] = false;
    };

    const ndcFromEvent = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: -((e.clientY - rect.top) / rect.height) * 2 + 1,
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (refs.current.paused) return;
      if (e.button === 2) {
        refs.current.waypoint = null;
        refs.current.waypointWorld = null;
        refs.current.targetInfo = null;
        bumpHud();
        return;
      }
      if (e.button !== 0) return;

      pointer.current.down = true;
      pointer.current.moved = false;
      pointer.current.orbiting = false;
      pointer.current.startX = e.clientX;
      pointer.current.startY = e.clientY;
      pointer.current.lastX = e.clientX;
      pointer.current.lastY = e.clientY;
      pointer.current.button = e.button;
      el.setPointerCapture(e.pointerId);
    };

    const applyOrbitDelta = (dx: number, dy: number) => {
      if (dx === 0 && dy === 0) return;

      const { quaternion } = refs.current.physics;
      _shipForward.set(0, 0, -1).applyQuaternion(quaternion);
      _fwdFlat.set(_shipForward.x, 0, _shipForward.z);
      if (_fwdFlat.lengthSq() < 1e-6) _fwdFlat.set(0, 0, 1);
      _fwdFlat.normalize();

      copyChaseRestOffset(
        _restOffset,
        _fwdFlat,
        chaseDistance.current,
        chaseHeightForDistance(
          chaseDistance.current,
          CHASE_CFG.minDistance,
          CHASE_CFG.maxDistance,
          CHASE_CFG.height
        )
      );

      _deltaQuat.setFromAxisAngle(_worldUp, -dx * ORBIT_SENSITIVITY);
      orbitQuat.current.premultiply(_deltaQuat);

      _orbitOffset.copy(_restOffset).applyQuaternion(orbitQuat.current);
      _orbitRight.crossVectors(_worldUp, _orbitOffset).normalize();
      if (_orbitRight.lengthSq() < 1e-6) _orbitRight.set(1, 0, 0);
      // Drag up (dy < 0) → orbit camera downward around the ship
      _deltaQuat.setFromAxisAngle(_orbitRight, -dy * ORBIT_SENSITIVITY);
      orbitQuat.current.premultiply(_deltaQuat);
      orbitQuat.current.normalize();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointer.current.down || pointer.current.button !== 0) return;

      const totalDx = e.clientX - pointer.current.startX;
      const totalDy = e.clientY - pointer.current.startY;
      if (!pointer.current.moved && Math.hypot(totalDx, totalDy) < DRAG_PIXEL_THRESHOLD) return;

      pointer.current.moved = true;
      if (!pointer.current.orbiting) {
        pointer.current.orbiting = true;
        void el.requestPointerLock();
      }

      if (document.pointerLockElement === el) {
        applyOrbitDelta(e.movementX, e.movementY);
        return;
      }

      const dx = e.clientX - pointer.current.lastX;
      const dy = e.clientY - pointer.current.lastY;
      pointer.current.lastX = e.clientX;
      pointer.current.lastY = e.clientY;
      applyOrbitDelta(dx, dy);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointer.current.down) return;
      pointer.current.down = false;
      pointer.current.orbiting = false;

      if (document.pointerLockElement === el) {
        document.exitPointerLock();
      }

      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }

      if (refs.current.paused || e.button !== 0) return;

      if (!pointer.current.moved) {
        const ndc = ndcFromEvent(e);
        const shipWorld = getShipWorldPosition(refs, _shipWorld);
        const hit = pickWaypointFromScreen(cameraRef.current, ndc.x, ndc.y, shipWorld);
        if (hit) {
          refs.current.waypointWorld = hit.clone();
          const frame = refs.current.planetFrame;
          if (frame) {
            pilotWorldToLocal(hit, frame, _wayLocal);
            refs.current.waypoint = _wayLocal.clone();
          } else {
            refs.current.waypoint = hit.clone();
          }
          refs.current.reticleWorld.copy(hit);
          refs.current.targetInfo = {
            type: 'void',
            name: 'Waypoint',
            distance: shipWorld.distanceTo(hit),
          };
          bumpHud();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      chaseDistance.current = THREE.MathUtils.clamp(
        chaseDistance.current + e.deltaY * 0.02,
        CHASE_CFG.minDistance,
        CHASE_CFG.maxDistance
      );
    };

    const onContextMenu = (e: Event) => e.preventDefault();

    const onPointerLockChange = () => {
      if (document.pointerLockElement !== el && pointer.current.down) {
        pointer.current.lastX = pointer.current.startX;
        pointer.current.lastY = pointer.current.startY;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('pointerlockchange', onPointerLockChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      if (document.pointerLockElement === el) {
        document.exitPointerLock();
      }
    };
  }, [gl, refs, bumpHud]);

  useFrame((_, dt) => {
    if (refs.current.paused) return;

    const keys = refs.current.keys;
    const boost = keys['Space'] === true;
    fovTarget.current = boost ? 88 : 70;
    const persp = camera as THREE.PerspectiveCamera;
    persp.fov += (fovTarget.current - persp.fov) * Math.min(1, dt * 4);
    persp.updateProjectionMatrix();
    persp.rotation.z = 0;

    let manualThrust = 0;
    if (keys['KeyE']) manualThrust += 1;
    if (keys['KeyC']) manualThrust -= 1;

    let manualVertical = 0;
    if (keys['KeyW']) manualVertical -= 1;
    if (keys['KeyS']) manualVertical += 1;

    let manualLateral = 0;
    if (keys['KeyA']) manualLateral += 1;
    if (keys['KeyD']) manualLateral -= 1;

    let manualYaw = 0;
    if (keys['KeyA']) manualYaw += 1;
    if (keys['KeyD']) manualYaw -= 1;

    let manualPitch = 0;
    if (keys['KeyW']) manualPitch -= 1;
    if (keys['KeyS']) manualPitch += 1;

    let manualRoll = 0;
    if (keys['KeyQ']) manualRoll += 1;

    /** W/A/S/D — snap chase to horizontal behind-ship offset and clear orbit drag. */
    const isSteering =
      keys['KeyW'] === true ||
      keys['KeyA'] === true ||
      keys['KeyS'] === true ||
      keys['KeyD'] === true;

    const miningActive = refs.current.mining?.active === true;
    const planetFrame = refs.current.planetFrame;
    /** Companion/belt rocks share the station-keep ring — skip pull while inside harvest scan range. */
    const nearHarvestRock = refs.current.miningCandidate !== null;

    if (!miningActive) {
      const { waypointArrived } = tickPilotPhysics(refs.current.physics, {
        dt,
        maxSpeed,
        waypoint: refs.current.waypoint,
        manualThrust,
        manualVertical,
        manualLateral,
        manualYaw: refs.current.waypoint ? 0 : manualYaw,
        manualPitch,
        manualRoll,
        boost,
        brake: keys['KeyZ'] === true,
      });

      if (waypointArrived) {
        refs.current.waypoint = null;
        refs.current.waypointWorld = null;
        refs.current.targetInfo = null;
      }
    }

    const { physics } = refs.current;

    const pilotingActive =
      miningActive ||
      !!refs.current.waypoint ||
      boost ||
      keys['KeyZ'] === true ||
      Math.abs(manualThrust) > 0.01 ||
      Math.abs(manualVertical) > 0.01 ||
      Math.abs(manualLateral) > 0.01 ||
      Math.abs(manualYaw) > 0.01 ||
      Math.abs(manualPitch) > 0.01 ||
      Math.abs(manualRoll) > 0.01;

    // Soft station-keep only when coasting — never fight active thrust, mining, or asteroid proximity.
    if (
      planetFrame &&
      !miningActive &&
      !nearHarvestRock &&
      !pilotingActive &&
      physics.velocity.lengthSq() < 9
    ) {
      applyStablePlanetOrbitLock(physics.position, planetFrame, 0.035);
      physics.velocity.multiplyScalar(Math.max(0, 1 - dt * 2));
    }

    getShipWorldPosition(refs, _shipWorld);
    const ship = shipGroupRef.current;
    if (ship) {
      if (planetFrame) {
        // Planet-local coords — parent group sits at homeworld center.
        ship.position.copy(physics.position);
      } else {
        ship.position.copy(_shipWorld);
      }
      ship.quaternion.copy(physics.quaternion);
    }

    // --- Chase camera: behind + above, looking where the ship is headed ---
    const position = _shipWorld;
    const { velocity, quaternion } = physics;
    const c = chase.current;

    _shipForward.set(0, 0, -1).applyQuaternion(quaternion);
    _fwdFlat.set(_shipForward.x, 0, _shipForward.z);
    if (_fwdFlat.lengthSq() < 1e-6) _fwdFlat.set(0, 0, 1);
    _fwdFlat.normalize();

    _velFlat.set(velocity.x, 0, velocity.z);
    // Chase offset is always horizontal (same fixed point behind the hull as A/D).
    // Ship pitch (W/S) does not tilt the camera — only clears orbit drag.
    _aimDir.copy(_fwdFlat);
    if (!isSteering && _velFlat.lengthSq() > 9) {
      _aimDir.copy(_velFlat).normalize().lerp(_fwdFlat, 0.45).normalize();
    }
    if (_aimDir.lengthSq() < 1e-6) _aimDir.set(0, 0, 1);

    if (isSteering) {
      c.aimDir.copy(_fwdFlat);
    } else {
      const aimT = 1 - Math.exp(-CHASE_CFG.headingSmooth * dt);
      c.aimDir.lerp(_aimDir, aimT).normalize();
    }

    copyChaseRestOffset(
      _restOffset,
      c.aimDir,
      chaseDistance.current,
      chaseHeightForDistance(
        chaseDistance.current,
        CHASE_CFG.minDistance,
        CHASE_CFG.maxDistance,
        CHASE_CFG.height
      )
    );

    if (isSteering) {
      const returnT = 1 - Math.exp(-CHASE_CFG.orbitReturn * dt);
      orbitQuat.current.slerp(new THREE.Quaternion(), returnT);
    }

    _orbitOffset.copy(_restOffset).applyQuaternion(orbitQuat.current);
    _camDesiredPos.copy(position).add(_orbitOffset);

    _camDesiredLook.copy(position).addScaledVector(
      _worldUp,
      chaseLookAtLiftForDistance(
        chaseDistance.current,
        CHASE_CFG.minDistance,
        CHASE_CFG.maxDistance,
        CHASE_CFG.lookAtLift,
        CHASE_CFG.height
      )
    );

    if (!c.initialized || chaseResetPending.current) {
      c.pos.copy(_camDesiredPos);
      c.look.copy(_camDesiredLook);
      c.aimDir.copy(_aimDir);
      c.initialized = true;
      chaseResetPending.current = false;
    }

    const posT = 1 - Math.exp(-CHASE_CFG.posSmooth * dt);
    const lookT = 1 - Math.exp(-CHASE_CFG.lookSmooth * dt);
    c.pos.lerp(_camDesiredPos, posT);
    c.look.lerp(_camDesiredLook, lookT);

    camera.position.copy(c.pos);
    camera.lookAt(c.look);
  });

  return null;
}
