'use client';

import { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Line, Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '@/lib/store';
import { Planet } from '@/lib/types';
import {
  useShipModel,
  cloneShipModel,
  applyShipHullMaterial,
} from '@/lib/ship-model';
import ShipContextMenu, { type ShipMenuAnchor } from './ShipContextMenu';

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
        color="#9aa3ad"
        emissive={color}
        emissiveIntensity={isSelected ? 0.2 : 0.06}
        metalness={0.88}
        roughness={0.38}
        flatShading
      />
    </mesh>
  );
}

function HullShip({ model, color, isSelected, isMoving }: {
  model: THREE.Group;
  color: string;
  isSelected?: boolean;
  isMoving?: boolean;
}) {
  const ref = useRef<THREE.Group>(null);

  useEffect(() => {
    applyShipHullMaterial(model, {
      accentColor: color,
      variant: 'galaxy',
      isSelected,
      isMoving,
    });
  }, [model, color, isSelected, isMoving]);

  return <primitive ref={ref} object={model} />;
}

function ShipMesh({ ship, systems, onClick, isSelected }: {
  ship: { id: string; x: number; y: number; z: number; status: string; destination: string | null; eta: number };
  systems: { id: string; x: number; y: number; z: number }[];
  onClick: (e: THREE.Event) => void;
  isSelected: boolean;
}) {
  const { scene, failed } = useShipModel();
  const cloned = useMemo(() => (scene ? cloneShipModel(scene) : null), [scene]);
  const isMoving = ship.status === 'moving';
  const color = isSelected ? '#ff4444' : isMoving ? '#4fc3f7' : '#9ccc65';

  const target = isMoving ? systems.find(s => s.id === ship.destination) : null;
  const rotation = useMemo(() => {
    if (!target) return [0, 0, 0];
    const dx = target.x - ship.x;
    const dz = target.z - ship.z;
    const angleY = Math.atan2(dx, dz);
    return [0, angleY, 0];
  }, [target, ship.x, ship.z]);

  return (
    <group position={[ship.x, ship.y + 1.0, ship.z]} rotation={rotation as [number, number, number]}>
      <group scale={0.12}>
        {cloned && !failed ? (
          <HullShip model={cloned} color={color} isSelected={isSelected} isMoving={isMoving} />
        ) : (
          <ShipFallback color={color} isSelected={isSelected} />
        )}
      </group>
      <mesh onClick={(e) => { e.stopPropagation(); onClick(e); }} visible={false}>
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

function GalaxyScene({
  onShipClick,
}: {
  onShipClick: (shipId: string, e: THREE.Event) => void;
}) {
  const state = useGameStore();
  const {
    systems, selectedSystem, selectedShips, empires, selectSystem,
    selectPlanet, toggleSelectShip, deselectAllShips,
    setCameraTarget, ships, playerId, showGrid,
  } = state;

  const playerShips = ships.filter(s => s.owner === playerId);

  const handleStarClick = (systemId: string) => {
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
              system={system as Parameters<typeof StarMesh>[0]['system']}
              onClick={(e) => {
                const native = (e as unknown as { nativeEvent?: MouseEvent }).nativeEvent;
                const isMulti = native?.shiftKey || native?.metaKey || native?.ctrlKey;
                if (!isMulti) handleStarClick(system.id);
                else handleStarClick(system.id);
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
                  <mesh onClick={(e) => { e.stopPropagation(); selectPlanet(planet.id); }}>
                    <sphereGeometry args={[0.08, 8, 8]} />
                    <meshStandardMaterial color="#44aa88" emissive="#113322" emissiveIntensity={0.3} />
                  </mesh>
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
            onClick={(e) => onShipClick(ship.id, e)}
            isSelected={selectedShips.includes(ship.id)}
          />
        </group>
      ))}
    </>
  );
}

export default function GalaxyView() {
  const { playerId, selectedShips, toggleSelectShip, setCameraTarget } = useGameStore();
  const [menuAnchor, setMenuAnchor] = useState<ShipMenuAnchor | null>(null);
  const [menuShipId, setMenuShipId] = useState<string | null>(null);

  const handleShipClick = (shipId: string, e: THREE.Event) => {
    const native = (e as unknown as { nativeEvent?: MouseEvent }).nativeEvent;
    const isMulti = native?.shiftKey || native?.metaKey || native?.ctrlKey;

    if (selectedShips.length > 0 && isMulti) {
      toggleSelectShip(shipId, true);
      setMenuAnchor(null);
      setMenuShipId(null);
      return;
    }

    if (selectedShips.length > 0 && !isMulti && selectedShips.includes(shipId) && selectedShips.length > 1) {
      toggleSelectShip(shipId, false);
      return;
    }

    toggleSelectShip(shipId, false);
    const ship = useGameStore.getState().ships.find((s) => s.id === shipId);
    if (ship) setCameraTarget([ship.x, ship.y, ship.z]);

    if (native && shipId) {
      const shipData = useGameStore.getState().ships.find((s) => s.id === shipId);
      if (shipData?.owner === playerId) {
        setMenuAnchor({ x: native.clientX, y: native.clientY });
        setMenuShipId(shipId);
      }
    }
  };

  const closeMenu = () => {
    setMenuAnchor(null);
    setMenuShipId(null);
  };

  return (
    <div className="w-full h-full relative" data-testid="galaxy-view">
      <Canvas camera={{ position: [0, 20, 30], fov: 60, near: 0.1, far: 200 }}>
        <GalaxyScene onShipClick={handleShipClick} />
        <CameraFocus />
      </Canvas>
      <ShipContextMenu
        anchor={menuAnchor}
        shipId={menuShipId}
        onClose={closeMenu}
      />
    </div>
  );
}
