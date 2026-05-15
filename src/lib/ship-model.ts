import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let cachedScene: THREE.Group | null = null;
let loadPromise: Promise<THREE.Group> | null = null;

/**
 * GLB nose points +Z; physics uses -Z as forward.
 * Apply this on a visual child group: worldForward = physicsQuat * MODEL_CORRECTION * (0,0,1).
 */
export const MODEL_CORRECTION_QUATERNION = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(0, 1, 0),
  Math.PI
);

/** Engine glow anchors in model-correction child space (−Z = behind ship / exhaust). */
export const ENGINE_OFFSET_LEFT = new THREE.Vector3(-0.35, 0, -1.15);
export const ENGINE_OFFSET_RIGHT = new THREE.Vector3(0.35, 0, -1.15);

/** Single ion trail origin — hull center, well aft of the engine bells. */
export const ION_TRAIL_ORIGIN = new THREE.Vector3(0, 0, -2.05);

/** @deprecated Use MODEL_CORRECTION_QUATERNION on a child group instead */
export const SHIP_MODEL_YAW_OFFSET = Math.PI;

/** Brushed titanium hull palette */
export const HULL_COLOR = '#9aa3ad';
export const HULL_COLOR_DARK = '#6b737c';

export type ShipHullVariant = 'pilot' | 'galaxy';

export interface ShipHullMaterialOptions {
  /** Subtle emissive tint for fleet / state (not full-body glow) */
  accentColor?: string;
  variant?: ShipHullVariant;
  isSelected?: boolean;
  isMoving?: boolean;
}

function emissiveStrength(opts: ShipHullMaterialOptions): number {
  if (opts.isSelected) return 0.22;
  if (opts.isMoving) return 0.1;
  if (opts.variant === 'pilot') return 0.08;
  return 0.05;
}

/** Steel / titanium PBR — low emissive, high metalness, flat facets. */
export function applyShipHullMaterial(
  group: THREE.Object3D,
  options: ShipHullMaterialOptions = {}
): void {
  const accent = options.accentColor ?? '#4a5c66';
  const eIntensity = emissiveStrength(options);

  group.traverse((child) => {
    if (!(child as THREE.Mesh).isMesh) return;
    const mesh = child as THREE.Mesh;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];

    const next = mats.map((m) => {
      const src = m as THREE.MeshStandardMaterial;
      const mat = src?.clone ? src.clone() : new THREE.MeshStandardMaterial();

      mat.color = new THREE.Color(HULL_COLOR);
      mat.metalness = 0.88;
      mat.roughness = 0.38;
      mat.emissive = new THREE.Color(accent);
      mat.emissiveIntensity = eIntensity;
      mat.toneMapped = true;
      mat.flatShading = true;
      mat.envMapIntensity = 1;

      if ('map' in mat && mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;

      return mat;
    });

    mesh.material = Array.isArray(mesh.material) ? next : next[0];
  });
}

/** @deprecated Use applyShipHullMaterial */
export function applyShipEmissive(group: THREE.Object3D, color: string, isSelected?: boolean) {
  applyShipHullMaterial(group, { accentColor: color, isSelected, variant: 'galaxy' });
}

export function loadShipModel(): Promise<THREE.Group> {
  if (cachedScene) return Promise.resolve(cachedScene);
  if (loadPromise) return loadPromise;

  const loader = new GLTFLoader();
  loadPromise = new Promise((resolve, reject) => {
    loader.load(
      '/models/Spaceship.glb',
      (gltf) => {
        cachedScene = gltf.scene;
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        console.error('[ship-model] Failed to load Spaceship.glb:', err);
        reject(err);
      }
    );
  });

  return loadPromise;
}

export function cloneShipModel(scene: THREE.Group): THREE.Group {
  const clone = scene.clone(true);
  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => m.clone());
      } else if (mesh.material) {
        mesh.material = (mesh.material as THREE.Material).clone();
      }
    }
  });
  return clone;
}

export function useShipModel() {
  const [scene, setScene] = useState<THREE.Group | null>(cachedScene);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (cachedScene) return;
    loadShipModel()
      .then((s) => setScene(s))
      .catch(() => setFailed(true));
  }, []);

  return { scene, failed };
}
