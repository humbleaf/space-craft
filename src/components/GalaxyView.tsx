'use client';

import { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls, Stars, Line, Html } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { useGameStore } from '@/lib/store';
import { Planet } from '@/lib/types';

/* ------------------------------------------------------------------ */
/*  Ship model — loaded once, shared across all ships                 */
/* ------------------------------------------------------------------ */

let cachedScene: THREE.Group | null = null;
let loadPromise: Promise<THREE.Group> | null = null;

function loadShipModel(): Promise<THREE.Group> {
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
        console.error('[GalaxyView] Failed to load Spaceship.glb:', err);
        reject(err);
      }
    );
  });

  return loadPromise;
}

function useShipModel() {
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

/* ------------------------------------------------------------------ */
/*  Components                                                        */
/* ------------------------------------------------------------------ */

function ShipRouteLine({ ship, systems }: {
  ship: { id: string; x: number; y: number; z: number; status: string; destination: string | null };
  systems: { id: string; x: number; y: number; z: number }[];
}) {
  if (ship.status !== 'moving' || !ship.destination) return null;
  const target = systems.find((s) => s.id === ship.destination);
  if (!target) return null;
  return (
    <Line
      points={[[ship.x, ship.y + 0.3, ship.z], [target.x, target.y + 0.3, target.z]]}
      color="#4fc3f7"
      lineWidth={0.5}
      dashed
      dashSize={0.4}
      gapSize={0.2}
    />
  );
}

function ShipFallback({ color = '#9ccc65', isSelected }: { color?: string; isSelected?: boolean }) {
  return (
    <mesh>
      <coneGeometry args={[0.15, 0.3, 4]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={isSelected ? 1.0 : 0.35}
        metalness={0.6}
        roughness={0.4}
      />
    </mesh>
  );
}

function EmissiveShip({ model, color, isSelected }: { model: THREE.Group; color: string; isSelected?: boolean }) {
  const ref = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat) {
          // preserve original diffuse base — only tint emissive slightly
          mat.emissive = new THREE.Color(color);
          mat.emissiveIntensity = isSelected ? 1.0 : 0.35;
          // lower roughness so surface catches ambient/star light better
          mat.roughness = Math.min(mat.roughness || 0.8, 0.4);
          mat.metalness = Math.max(mat.metalness || 0.0, 0.6);
        }
      }
    });
  }, [color, isSelected]);

  return <primitive ref={ref} object={model} />;
}

function ShipMesh({ ship, systems, onClick, isSelected }: {
  ship: { id: string; x: number; y: number; z: number; status: string; destination: string | null; eta: number };
  systems: { id: string; x: number; y: number; z: number }[];
  onClick: (e: THREE.Event) => void;
  isSelected: boolean;
}) {
  const { scene, failed } = useShipModel();
  const cloned = useMemo(() => scene?.clone() ?? null, [scene]);
  const isMoving = ship.status === 'moving';
  const color = isSelected ? '#ff4444' : isMoving ? '#4fc3f7' : '#9ccc65';

  // face destination when moving
  const target = isMoving ? systems.find(s => s.id === ship.destination) : null;
  const rotation = useMemo(() => {
    if (!target) return [0, 0, 0];
    const dx = target.x - ship.x;
    const dz = target.z - ship.z;
    const angleY = Math.atan2(dx, dz); // face direction of travel
    return [0, angleY, 0];
  }, [target, ship.x, ship.z]);

  return (
    <group position={[ship.x, ship.y + 1.0, ship.z]} rotation={rotation as any}>
      <group scale={0.12}>
        {cloned && !failed ? (
          <EmissiveShip model={cloned} color={color} isSelected={isSelected} />
        ) : (
          <ShipFallback color={color} isSelected={isSelected} />
        )}
      </group>
      {/* invisible click-catcher sphere so tiny ships are clickable from any angle */}
      <mesh
        onClick={(e) => { e.stopPropagation(); onClick(e); }}
        visible={false}
      >
        <sphereGeometry args={[1.2, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      {isSelected && (
        <mesh>
          <sphereGeometry args={[0.4, 16, 16]} />
          <meshBasicMaterial color={color} transparent opacity={0.3} wireframe />
        </mesh>
      )}
      {isMoving && ship.eta > 0 && (
        <Html position={[0, 0.6, 0]} center style={{ pointerEvents: 'none' }} zIndexRange={[2, 0]}>
          <div style={{ color: '#4fc3f7', fontSize: '9px', fontWeight: 'bold', textShadow: '0 0 4px #000', whiteSpace: 'nowrap' }}>
            {ship.eta}
          </div>
        </Html>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */

function StarMesh({ system, onClick, isSelected, isOwned, ownerColor }: {
  system: { id: string; x: number; y: number; z: number; size: number; color: string; name: string; owner: string | null; planets: Planet[] };
  onClick: (e: THREE.Event) => void;
  isSelected: boolean;
  isOwned: boolean;
  ownerColor: string | null;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.scale.setScalar(system.size * (1 + Math.sin(state.clock.elapsedTime * 0.5 + system.x) * 0.05));
    }
  });

  const color = new THREE.Color(system.color ?? '#ffffff');

  return (
    <group position={[system.x, system.y, system.z]}>
      <pointLight color={color} intensity={2} distance={system.size * 8} decay={2} />
      <mesh ref={meshRef} onClick={(e) => { e.stopPropagation(); onClick(e); }}>
        <sphereGeometry args={[system.size, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} roughness={0.8} />
      </mesh>
      {isOwned && ownerColor && (
        <>
          <mesh>
            <sphereGeometry args={[system.size + 0.15, 16, 16]} />
            <meshBasicMaterial color={ownerColor} transparent opacity={0.3} wireframe />
          </mesh>
          <Line points={[[0,0,0],[0,system.size+0.5,0]]} color={ownerColor} lineWidth={1} />
        </>
      )}
      {isSelected && (
        <mesh>
          <sphereGeometry args={[system.size + 0.3, 16, 16]} />
          <meshBasicMaterial color="#fff" transparent opacity={0.2} wireframe />
        </mesh>
      )}
      <Html position={[0, system.size + 0.8, 0]} center style={{ pointerEvents: 'none', userSelect: 'none' }}>
        <div style={{ color: isOwned ? ownerColor || '#fff' : '#aaa', fontSize: '10px', fontWeight: isOwned ? 'bold' : 'normal', textShadow: '0 0 4px #000', whiteSpace: 'nowrap' }}>
          {system.name}
        </div>
      </Html>
    </group>
  );
}

function GridLines({ range }: { range: number }) {
  const points = useMemo(() => {
    const lines: [number, number, number][][] = [];
    const step = 5;
    for (let i = -range; i <= range; i += step) {
      lines.push([[i, 0, -range], [i, 0, range]]);
      lines.push([[-range, 0, i], [range, 0, i]]);
    }
    return lines;
  }, [range]);

  return <>{points.map((pts, i) => (
    <Line key={i} points={pts} color="#1a1a2e" lineWidth={0.5} />
  ))}</>;
}

function CameraFocus() {
  const cameraTarget = useGameStore((s) => s.cameraTarget);
  const controlsRef = useRef<any>(null);

  useFrame(() => {
    if (!controlsRef.current) return;
    const t = controlsRef.current.target;
    const [tx, ty, tz] = cameraTarget;
    t.x += (tx - t.x) * 0.08;
    t.y += (ty - t.y) * 0.08;
    t.z += (tz - t.z) * 0.08;
    controlsRef.current.update();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan
      enableZoom
      enableRotate
      minDistance={5}
      maxDistance={80}
      maxPolarAngle={Math.PI / 2.1}
      minPolarAngle={0.1}
    />
  );
}

function SceneBackground({ onClick }: { onClick: () => void }) {
  return (
    <mesh onClick={(e) => { e.stopPropagation(); onClick(); }} position={[0, -10, 0]}>
      <planeGeometry args={[500, 500]} />
      <meshBasicMaterial transparent opacity={0} />
    </mesh>
  );
}

function GalaxyScene() {
  const state = useGameStore();
  const {
    systems, selectedSystem, selectedShips, empires, selectSystem,
    selectPlanet, toggleSelectShip, deselectAllShips,
    setCameraTarget, ships, playerId, showGrid,
  } = state;

  const playerShips = ships.filter(s => s.owner === playerId);

  const handleStarClick = (systemId: string, isMulti: boolean) => {
    const system = systems.find(s => s.id === systemId);
    if (selectedShips.length > 0) {
      const arrivedSystem = systems.find(s => s.id === systemId);
      if (arrivedSystem) {
        state.setShipDestinations(selectedShips, systemId);
        state.setCameraTarget([arrivedSystem.x, arrivedSystem.y, arrivedSystem.z]);
      }
    } else {
      selectSystem(systemId);
    }
    if (system) {
      setCameraTarget([system.x, system.y, system.z]);
    }
  };

  return (
    <>
      <ambientLight intensity={0.1} />
      <Stars radius={100} depth={50} count={2000} factor={4} saturation={0} fade speed={1} />
      {showGrid && <GridLines range={30} />}
      <SceneBackground onClick={() => deselectAllShips()} />

      {systems.map((system) => {
        const ownerEmpire = system.owner ? empires.find(e => e.id === system.owner) : null;
        return (
          <group key={system.id}>
            <StarMesh
              system={system as any}
              onClick={(e) => {
                const native = (e as any).nativeEvent;
                const isMulti = native?.shiftKey || native?.metaKey || native?.ctrlKey;
                handleStarClick(system.id, isMulti);
              }}
              isSelected={selectedSystem === system.id}
              isOwned={system.owner !== null}
              ownerColor={ownerEmpire?.color || null}
            />
            {selectedSystem === system.id && system.planets.map((planet, i) => {
              const angle = (i / system.planets.length) * Math.PI * 2;
              const orbitR = system.size + 0.8 + i * 0.25;
              return (
                <group key={planet.id} position={[Math.cos(angle)*orbitR, 0, Math.sin(angle)*orbitR]}>
                  <mesh
                    onClick={(e) => { e.stopPropagation(); selectPlanet(planet.id); }}
                  >
                    <sphereGeometry args={[0.08, 8, 8]} />
                    <meshStandardMaterial color="#44aa88" emissive="#113322" emissiveIntensity={0.3} />
                  </mesh>
                  {/* large invisible click-catcher for distant planets */}
                  <mesh onClick={(e) => { e.stopPropagation(); selectPlanet(planet.id); }} visible={false}>
                    <sphereGeometry args={[0.6, 8, 8]} />
                    <meshBasicMaterial transparent opacity={0} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      })}

      {playerShips.map((ship) => (
        <group key={ship.id}>
          <ShipRouteLine ship={ship} systems={systems} />
          <ShipMesh
            ship={ship}
            systems={systems}
            onClick={(e) => {
              const native = (e as any).nativeEvent;
              const isMulti = native?.shiftKey || native?.metaKey || native?.ctrlKey;
              toggleSelectShip(ship.id, isMulti);
              setCameraTarget([ship.x, ship.y, ship.z]);
            }}
            isSelected={selectedShips.includes(ship.id)}
          />
        </group>
      ))}
    </>
  );
}

export default function GalaxyView() {
  return (
    <div className="w-full h-full" data-testid="galaxy-view">
      <Canvas camera={{ position: [0, 20, 30], fov: 60, near: 0.1, far: 200 }}>
        <GalaxyScene />
        <CameraFocus />
      </Canvas>
    </div>
  );
}
