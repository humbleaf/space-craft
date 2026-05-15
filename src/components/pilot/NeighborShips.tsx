'use client';

import { useMemo } from 'react';
import * as THREE from 'three';
import { useShipModel, cloneShipModel, applyShipHullMaterial, HULL_COLOR } from '@/lib/ship-model';
import { getNeighborShips } from '@/lib/pilot-scene-builder';
import type { Ship } from '@/lib/types';

function NeighborShipMesh({
  ship,
  localPos,
  onPick,
}: {
  ship: Ship;
  localPos: [number, number, number];
  onPick: (ship: Ship) => void;
}) {
  const { scene, failed } = useShipModel();
  const cloned = useMemo(() => (scene ? cloneShipModel(scene) : null), [scene]);

  useMemo(() => {
    if (cloned) applyShipHullMaterial(cloned, { accentColor: '#5a7a8a', variant: 'galaxy' });
  }, [cloned]);

  return (
    <group position={localPos}>
      <group scale={0.12}>
        {cloned && !failed ? (
          <primitive object={cloned} />
        ) : (
          <mesh>
            <coneGeometry args={[0.15, 0.3, 4]} />
            <meshStandardMaterial color={HULL_COLOR} metalness={0.88} roughness={0.38} flatShading />
          </mesh>
        )}
      </group>
      <mesh
        visible={false}
        onClick={(e) => {
          e.stopPropagation();
          onPick(ship);
        }}
      >
        <sphereGeometry args={[2.5, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
    </group>
  );
}

export default function NeighborShips({
  ships,
  pilotedShipId,
  localOrigin,
  onPickShip,
}: {
  ships: Ship[];
  pilotedShipId: string;
  localOrigin: { x: number; y: number; z: number };
  onPickShip: (ship: Ship) => void;
}) {
  const neighbors = useMemo(
    () => getNeighborShips(ships, pilotedShipId, localOrigin),
    [ships, pilotedShipId, localOrigin]
  );

  return (
    <>
      {neighbors.map(({ ship, localPos }) => (
        <NeighborShipMesh key={ship.id} ship={ship} localPos={localPos} onPick={onPickShip} />
      ))}
    </>
  );
}
