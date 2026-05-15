'use client';

import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  buildPlanetRenderList,
  bakePlanetTexture,
  buildPilotPlanetFrame,
  hashSeed,
  type PlanetRenderData,
} from '@/lib/pilot-scene-builder';
import type { StarSystem } from '@/lib/types';
import type { CompanionAsteroidApi } from '@/lib/pilot-asteroid-query';
import { useGameStore } from '@/lib/store';
import { getShipWorldPosition, usePilotRefs } from './pilot-context';
import PlanetCompanionAsteroids from './PlanetCompanionAsteroids';

function PlanetOrb({
  data,
  orbitIndex,
  isHomePlanet,
  companionSeed,
  companionApiRef,
  onApproach,
}: {
  data: PlanetRenderData;
  orbitIndex: number;
  isHomePlanet: boolean;
  companionSeed: number;
  companionApiRef?: React.MutableRefObject<CompanionAsteroidApi | null>;
  onApproach: (planetId: string, name: string) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const spawnAnchor = useMemo(() => {
    if (!isHomePlanet) return undefined;
    const frame = buildPilotPlanetFrame(data);
    return {
      radius: frame.orbitRadius,
      altitude: frame.orbitAltitude,
      angle: data.orbitAngle + 0.5,
    };
  }, [isHomePlanet, data]);

  const texUrl = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      return bakePlanetTexture(data.planet);
    } catch {
      return null;
    }
  }, [data.planet]);
  const texture = useMemo(() => {
    if (!texUrl) return null;
    const t = new THREE.TextureLoader().load(texUrl);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [texUrl]);

  return (
    <group ref={groupRef} position={data.localPosition}>
      <mesh
        onClick={(e) => {
          e.stopPropagation();
          onApproach(data.planet.id, data.planet.name);
        }}
      >
        <sphereGeometry args={[data.radius, 40, 40]} />
        <meshStandardMaterial
          map={texture ?? undefined}
          color={texture ? '#ffffff' : data.color}
          emissive={new THREE.Color(data.color)}
          emissiveIntensity={isHomePlanet ? 0.22 : 0.12}
          roughness={0.7}
        />
      </mesh>
      <mesh scale={data.radius * 1.06}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshBasicMaterial color={data.color} transparent opacity={0.1} side={THREE.BackSide} />
      </mesh>
      {data.planet.owner && (
        <mesh position={[data.radius * 2.1, data.radius * 0.35, 0]}>
          <sphereGeometry args={[data.radius * 0.2, 12, 12]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.9} />
        </mesh>
      )}
      {isHomePlanet && (
        <PlanetCompanionAsteroids
          planetIndex={orbitIndex}
          seed={companionSeed}
          planetRef={groupRef}
          apiRef={companionApiRef}
          spawnAnchor={spawnAnchor}
        />
      )}
    </group>
  );
}

export default function LocalSystem({
  hostSystem,
  localOrigin,
  homePlanetIndex,
  companionSeed,
  companionApiRef,
}: {
  hostSystem: StarSystem | null;
  localOrigin: { x: number; y: number; z: number };
  homePlanetIndex: number;
  companionSeed: number;
  companionApiRef: React.MutableRefObject<CompanionAsteroidApi | null>;
}) {
  const { refs } = usePilotRefs();
  const addToast = useGameStore((s) => s.addToast);

  const planets = useMemo(
    () =>
      hostSystem ? buildPlanetRenderList(hostSystem, localOrigin, homePlanetIndex) : [],
    [hostSystem, localOrigin, homePlanetIndex]
  );

  const approached = useRef(new Set<string>());

  const handleApproach = (planetId: string, name: string) => {
    if (approached.current.has(planetId)) return;
    const p = planets.find((pl) => pl.planet.id === planetId);
    if (!p) return;
    const shipWorld = getShipWorldPosition(refs);
    const planetWorld = new THREE.Vector3(...p.localPosition);
    const dist = shipWorld.distanceTo(planetWorld);
    if (dist > p.radius * 4) return;
    approached.current.add(planetId);
    addToast(`Approaching ${name}`, 'info');
    if (p.planet.owner) {
      addToast(`Press Planet Surface in colony view to land on ${name}`, 'info');
    }
  };

  if (!hostSystem) return null;

  return (
    <group>
      {planets.map((data, i) => (
        <PlanetOrb
          key={data.planet.id}
          data={data}
          orbitIndex={i}
          isHomePlanet={i === homePlanetIndex}
          companionSeed={companionSeed}
          companionApiRef={companionApiRef}
          onApproach={handleApproach}
        />
      ))}
    </group>
  );
}
