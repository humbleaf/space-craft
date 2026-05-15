import * as THREE from 'three';

export const PILOT_SCALE = 100;
export const SPEED_SCALE = 5;
export const THRUST_MAX = 28;
export const DRAG = 0.996;
export const ANGULAR_SPEED = 5;
export const WAYPOINT_ARRIVE = 18;
export const VELOCITY_STEER_SPEED = 4;
export const VERTICAL_THRUST_MAX = 20;
export const LATERAL_THRUST_MAX = 20;
export const PITCH_RATE = 1.2;
export const YAW_RATE = 1.8;

export interface PilotPhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  quaternion: THREE.Quaternion;
  throttle: number;
  enginePower: number;
  liftPower: number;
  verticalThrottle: number;
  lateralThrottle: number;
  boosting: boolean;
}

export interface PilotPhysicsInput {
  dt: number;
  maxSpeed: number;
  waypoint: THREE.Vector3 | null;
  manualThrust: number;
  manualVertical: number;
  manualLateral: number;
  /** Yaw input (A/D) — rotates ship model left/right. */
  manualYaw: number;
  /** Pitch input (W/S) — rotates ship model nose down/up. */
  manualPitch: number;
  manualRoll: number;
  boost: boolean;
  brake: boolean;
}

export interface PilotPhysicsResult {
  waypointArrived: boolean;
}

export function createPilotPhysicsState(
  position: THREE.Vector3 = new THREE.Vector3(0, 0, 0)
): PilotPhysicsState {
  return {
    position: position.clone(),
    velocity: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
    throttle: 0,
    enginePower: 0,
    liftPower: 0,
    verticalThrottle: 0,
    lateralThrottle: 0,
    boosting: false,
  };
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _toWp = new THREE.Vector3();
const _horizontal = new THREE.Vector3();
const _shipForward = new THREE.Vector3(0, 0, -1);

/** Forward speed along the ship nose (E/C thrust axis only). */
/** Halt mining orbit drift — call when mining ends or is cancelled. */
export function stopPilotMiningMotion(state: PilotPhysicsState): void {
  state.velocity.set(0, 0, 0);
  state.throttle = 0;
  state.enginePower = 0;
  state.liftPower = 0;
  state.verticalThrottle = 0;
  state.lateralThrottle = 0;
  state.boosting = false;
}

export function getPilotForwardSpeed(state: PilotPhysicsState): number {
  _forward.set(0, 0, -1).applyQuaternion(state.quaternion);
  return Math.max(0, state.velocity.dot(_forward));
}

function clampForwardSpeed(state: PilotPhysicsState, cap: number): void {
  _forward.set(0, 0, -1).applyQuaternion(state.quaternion);
  const fwd = state.velocity.dot(_forward);
  if (fwd > cap) {
    state.velocity.addScaledVector(_forward, cap - fwd);
  } else if (fwd < 0) {
    state.velocity.addScaledVector(_forward, -fwd);
  }
}

function clampAxisSpeed(
  state: PilotPhysicsState,
  axis: THREE.Vector3,
  cap: number
): void {
  const spd = state.velocity.dot(axis);
  if (Math.abs(spd) > cap) {
    state.velocity.addScaledVector(axis, Math.sign(spd) * cap - spd);
  }
}

/** Yaw only — preserves pitch (X) and roll (Z) from manual flight. */
function yawTowardHorizontalDirection(
  quat: THREE.Quaternion,
  direction: THREE.Vector3,
  dt: number,
  turnRate: number
): void {
  _horizontal.set(direction.x, 0, direction.z);
  if (_horizontal.lengthSq() < 1e-8) return;
  _horizontal.normalize();

  _euler.setFromQuaternion(quat, 'YXZ');
  _forward.set(0, 0, -1).applyQuaternion(quat);
  const currentYaw = Math.atan2(_forward.x, _forward.z);
  const targetYaw = Math.atan2(_horizontal.x, _horizontal.z);
  let delta = targetYaw - currentYaw;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;

  _euler.y += delta * Math.min(1, turnRate * dt);
  quat.setFromEuler(_euler);
  quat.normalize();
}

function decayVelocityOnAxis(
  velocity: THREE.Vector3,
  axis: THREE.Vector3,
  factor: number
): void {
  const comp = velocity.dot(axis);
  velocity.addScaledVector(axis, -comp * factor);
}

export function tickPilotPhysics(
  state: PilotPhysicsState,
  input: PilotPhysicsInput
): PilotPhysicsResult {
  const {
    dt,
    maxSpeed,
    waypoint,
    manualThrust,
    manualVertical,
    manualLateral,
    manualYaw,
    manualPitch,
    manualRoll,
    boost,
    brake,
  } = input;
  const cap = maxSpeed * (boost ? 2 : 1);
  state.boosting = boost;
  let waypointArrived = false;

  const speed = getPilotForwardSpeed(state);

  state.verticalThrottle +=
    (manualVertical - state.verticalThrottle) * Math.min(1, dt * 5);
  if (manualVertical === 0) {
    state.verticalThrottle *= 1 - Math.min(1, dt * 4);
  }

  state.lateralThrottle +=
    (manualLateral - state.lateralThrottle) * Math.min(1, dt * 5);
  if (manualLateral === 0) {
    state.lateralThrottle *= 1 - Math.min(1, dt * 4);
  }

  const targetLift = Math.max(
    Math.abs(state.verticalThrottle),
    Math.abs(state.lateralThrottle) * 0.65
  );
  state.liftPower += (targetLift - state.liftPower) * Math.min(1, dt * 10);

  if (manualYaw !== 0 || manualPitch !== 0 || manualRoll !== 0) {
    _euler.setFromQuaternion(state.quaternion, 'YXZ');
    _euler.y += manualYaw * dt * YAW_RATE;
    _euler.x += manualPitch * dt * PITCH_RATE;
    _euler.z += manualRoll * dt * 1.2;
    state.quaternion.setFromEuler(_euler);
    state.quaternion.normalize();
  }

  let targetThrottle = state.throttle;
  const manualOrienting = manualYaw !== 0 || manualPitch !== 0;

  if (manualThrust !== 0) {
    targetThrottle = Math.max(0, Math.min(1, state.throttle + manualThrust * dt * 0.8));
  } else if (waypoint && !manualOrienting) {
    _toWp.copy(waypoint).sub(state.position);
    const dist = _toWp.length();
    if (dist > WAYPOINT_ARRIVE) {
      _horizontal.set(state.velocity.x, 0, state.velocity.z);
      if (speed > VELOCITY_STEER_SPEED && _horizontal.lengthSq() > 0.25) {
        yawTowardHorizontalDirection(state.quaternion, _horizontal, dt, ANGULAR_SPEED);
      } else {
        _horizontal.set(_toWp.x, 0, _toWp.z);
        if (_horizontal.lengthSq() > 0.01) {
          yawTowardHorizontalDirection(
            state.quaternion,
            _horizontal,
            dt,
            ANGULAR_SPEED * 0.85
          );
        }
      }
      targetThrottle = Math.min(1, Math.max(0.35, dist / 100));
      if (dist < 50) targetThrottle *= Math.max(0.25, dist / 50);
    } else {
      targetThrottle = 0;
      waypointArrived = true;
      state.velocity.multiplyScalar(0.85);
    }
  }

  state.throttle += (targetThrottle - state.throttle) * Math.min(1, dt * 4);

  if (brake) {
    state.velocity.multiplyScalar(0.92);
    state.throttle *= 0.9;
  }

  state.quaternion.normalize();
  _forward.set(0, 0, -1).applyQuaternion(state.quaternion);
  _right.set(1, 0, 0).applyQuaternion(state.quaternion);
  _up.set(0, 1, 0).applyQuaternion(state.quaternion);

  const thrust = state.throttle * THRUST_MAX * (boost ? 1.8 : 1);
  const targetEngine = thrust > 0.01 ? state.throttle : 0;
  if (thrust > 0.01) {
    state.velocity.addScaledVector(_forward, thrust * dt);
  }
  state.enginePower += (targetEngine - state.enginePower) * Math.min(1, dt * 12);

  clampForwardSpeed(state, cap);

  const strafeCap = cap * 0.55;
  const vertThrust = state.verticalThrottle * VERTICAL_THRUST_MAX * dt;
  if (Math.abs(vertThrust) > 1e-6) {
    state.velocity.addScaledVector(_up, vertThrust);
  }
  clampAxisSpeed(state, _up, strafeCap);

  const latThrust = state.lateralThrottle * LATERAL_THRUST_MAX * dt;
  if (Math.abs(latThrust) > 1e-6) {
    state.velocity.addScaledVector(_right, latThrust);
  }
  clampAxisSpeed(state, _right, strafeCap);

  state.velocity.multiplyScalar(DRAG);
  if (manualVertical === 0) {
    decayVelocityOnAxis(state.velocity, _up, 0.008);
  }
  if (manualLateral === 0) {
    decayVelocityOnAxis(state.velocity, _right, 0.008);
  }

  state.position.addScaledVector(state.velocity, dt);

  return { waypointArrived };
}

/** Pick a world point under the cursor for waypoint placement. */
export function pickWaypointFromScreen(
  camera: THREE.Camera,
  ndcX: number,
  ndcY: number,
  shipPosition: THREE.Vector3
): THREE.Vector3 | null {
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

  const camDir = new THREE.Vector3();
  camera.getWorldDirection(camDir);
  const viewPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(camDir, shipPosition.clone());
  const hitView = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(viewPlane, hitView)) {
    return hitView;
  }

  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -shipPosition.y);
  const hitGround = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(groundPlane, hitGround)) {
    return hitGround;
  }

  return null;
}

export function eulerFromQuaternion(q: THREE.Quaternion): [number, number, number] {
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
  return [e.x, e.y, e.z];
}

export function getMaxPilotSpeed(designSpeed: number): number {
  return Math.max(8, designSpeed * SPEED_SCALE);
}

export function galaxyToLocal(
  world: { x: number; y: number; z: number },
  origin: { x: number; y: number; z: number }
): THREE.Vector3 {
  return new THREE.Vector3(
    (world.x - origin.x) * PILOT_SCALE,
    (world.y - origin.y) * PILOT_SCALE,
    (world.z - origin.z) * PILOT_SCALE
  );
}

export function localToGalaxy(
  local: THREE.Vector3,
  origin: { x: number; y: number; z: number }
): { x: number; y: number; z: number } {
  return {
    x: origin.x + local.x / PILOT_SCALE,
    y: origin.y + local.y / PILOT_SCALE,
    z: origin.z + local.z / PILOT_SCALE,
  };
}
