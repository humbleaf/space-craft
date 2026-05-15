'use client';

import { useMemo, useRef } from 'react';
import { useGameStore } from '@/lib/store';
import {
  hashSeed,
  getNeighborShips,
  getSunLocalPosition,
  pilotWorldToLocal,
} from '@/lib/pilot-scene-builder';
import { createPilotAsteroidQueryApi } from '@/lib/pilot-asteroid-query';
import type { CompanionAsteroidApi } from '@/lib/pilot-asteroid-query';
import * as THREE from 'three';
import { getMaxPilotSpeed } from '@/lib/pilot-physics';
import PilotEnvironment from './PilotEnvironment';
import LocalSystem from './LocalSystem';
import AsteroidField, { type AsteroidFieldApi } from './AsteroidField';
import NeighborShips from './NeighborShips';
import PlayerShip from './PlayerShip';
import PilotControls from './PilotControls';
import PilotPostprocessing from './PilotPostprocessing';
import WaypointMarker from './WaypointMarker';
import PilotMining from './PilotMining';
import { getShipWorldPosition, usePilotRefs } from './pilot-context';

export default function PilotScene() {
  const { refs, bumpHud } = usePilotRefs();
  const pilotSession = useGameStore((s) => s.pilotSession);
  const systems = useGameStore((s) => s.systems);
  const ships = useGameStore((s) => s.ships);
  const shipDesigns = useGameStore((s) => s.shipDesigns);
  const pilotedShipId = useGameStore((s) => s.pilotedShipId);

  const beltApiRef = useRef<AsteroidFieldApi | null>(null);
  const companionApiRef = useRef<CompanionAsteroidApi | null>(null);
  const queryApiRef = useRef<ReturnType<typeof createPilotAsteroidQueryApi> | null>(null);
  if (!queryApiRef.current) {
    queryApiRef.current = createPilotAsteroidQueryApi(beltApiRef, companionApiRef);
  }

  const hostSystem = useMemo(
    () => systems.find((sys) => sys.id === pilotSession?.hostSystemId) ?? null,
    [systems, pilotSession?.hostSystemId]
  );

  const localOrigin = pilotSession?.localOrigin ?? { x: 0, y: 0, z: 0 };

  const pilotShip = useMemo(
    () => ships.find((s) => s.id === pilotedShipId) ?? null,
    [ships, pilotedShipId]
  );

  const homePlanetIndex = pilotSession?.homePlanetIndex ?? 0;

  const sunCenter = useMemo(
    () => getSunLocalPosition(hostSystem, localOrigin),
    [hostSystem, localOrigin]
  );

  const maxSpeed = useMemo(() => {
    const design = shipDesigns.find((d) => d.id === pilotShip?.designId);
    return getMaxPilotSpeed(design?.speed ?? 3);
  }, [shipDesigns, pilotShip]);

  const asteroidSeed = useMemo(
    () => hashSeed(pilotedShipId ?? 'pilot', pilotSession?.hostSystemId ?? 'void'),
    [pilotedShipId, pilotSession?.hostSystemId]
  );

  const companionSeed = useMemo(
    () => hashSeed(pilotedShipId ?? 'pilot', 'companions'),
    [pilotedShipId]
  );

  const handlePickShip = (ship: import('@/lib/types').Ship) => {
    const neighbors = getNeighborShips(ships, pilotedShipId ?? '', localOrigin);
    const n = neighbors.find((x) => x.ship.id === ship.id);
    if (n) {
      const world = new THREE.Vector3(...n.localPos);
      refs.current.waypointWorld = world;
      const frame = refs.current.planetFrame;
      if (frame) {
        refs.current.waypoint = pilotWorldToLocal(world, frame);
      } else {
        refs.current.waypoint = world;
      }
    }
    refs.current.targetInfo = {
      type: 'ship',
      name: ship.name,
      distance: n
        ? getShipWorldPosition(refs).distanceTo(new THREE.Vector3(...n.localPos))
        : 0,
    };
    bumpHud();
  };

  return (
    <>
      <PilotEnvironment hostSystem={hostSystem} localOrigin={localOrigin} />
      <LocalSystem
        hostSystem={hostSystem}
        localOrigin={localOrigin}
        homePlanetIndex={homePlanetIndex}
        companionSeed={companionSeed}
        companionApiRef={companionApiRef}
      />
      <AsteroidField seed={asteroidSeed} sunCenter={sunCenter} apiRef={beltApiRef} />
      <PilotMining queryApiRef={queryApiRef} />
      <NeighborShips
        ships={ships}
        pilotedShipId={pilotedShipId ?? ''}
        localOrigin={localOrigin}
        onPickShip={handlePickShip}
      />
      {pilotSession?.homePlanetWorld ? (
        <group position={pilotSession.homePlanetWorld}>
          <PlayerShip />
        </group>
      ) : (
        <PlayerShip />
      )}
      <WaypointMarker />
      <PilotControls maxSpeed={maxSpeed} />
      <PilotPostprocessing />
    </>
  );
}
