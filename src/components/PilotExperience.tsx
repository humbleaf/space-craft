'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '@/lib/store';
import { getPilotExitSnapshot } from '@/lib/pilot-exit';
import { PilotRuntimeProvider, usePilotRefs } from './pilot/pilot-context';
import PilotScene from './pilot/PilotScene';
import PilotHUD from './PilotHUD';
import PilotPauseMenu from './PilotPauseMenu';
import PilotErrorBoundary from './pilot/PilotErrorBoundary';

function PilotExperienceInner() {
  const { refs } = usePilotRefs();
  const exitPilotMode = useGameStore((s) => s.exitPilotMode);
  const pilotedShipId = useGameStore((s) => s.pilotedShipId);
  const rotationApplied = useRef(false);

  const [pauseOpen, setPauseOpen] = useState(false);
  const [fade, setFade] = useState(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setFade(1));
    return () => cancelAnimationFrame(id);
  }, []);

  // Apply saved rotation once per pilot session — not on every ships[] store update.
  useEffect(() => {
    rotationApplied.current = false;
  }, [pilotedShipId]);

  useEffect(() => {
    if (!pilotedShipId || rotationApplied.current) return;
    const ship = useGameStore.getState().ships.find((s) => s.id === pilotedShipId);
    if (ship?.rotation) {
      const [x, y, z] = ship.rotation;
      refs.current.physics.quaternion.setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
    }
    rotationApplied.current = true;
  }, [pilotedShipId, refs]);

  const handleExit = useCallback(() => {
    setFade(0);
    window.setTimeout(() => {
      exitPilotMode(getPilotExitSnapshot(refs));
    }, 280);
  }, [exitPilotMode, refs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        if (pauseOpen) {
          refs.current.paused = false;
          setPauseOpen(false);
        } else {
          refs.current.paused = true;
          setPauseOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pauseOpen, refs]);

  return (
    <div
      className="absolute inset-0 z-30 bg-black transition-opacity duration-300"
      style={{ opacity: fade }}
      data-testid="pilot-view"
    >
      <Canvas
        camera={{ position: [0, 2.5, 7], fov: 70, near: 0.1, far: 50000 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        style={{ width: '100%', height: '100%' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#050810');
        }}
      >
        <PilotScene />
      </Canvas>
      <PilotHUD />
      <PilotPauseMenu
        open={pauseOpen}
        onClose={() => {
          refs.current.paused = false;
          setPauseOpen(false);
        }}
      />
      <button
        type="button"
        onClick={handleExit}
        className="absolute top-3 left-3 z-40 px-3 py-1.5 text-xs bg-black/60 border border-gray-700 text-gray-300 rounded hover:bg-gray-800 pointer-events-auto"
      >
        ← Galaxy
      </button>
    </div>
  );
}

export default function PilotExperience() {
  const pilotSession = useGameStore((s) => s.pilotSession);

  if (!pilotSession) {
    return (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black text-gray-400">
        No active pilot session
      </div>
    );
  }

  return (
    <PilotErrorBoundary>
      <PilotRuntimeProvider
        key={pilotSession.shipId}
        spawnLocal={pilotSession.spawnLocal}
        planetFrame={{
          homePlanetWorld: pilotSession.homePlanetWorld,
          orbitRadius: pilotSession.orbitRadius,
          orbitAltitude: pilotSession.orbitAltitude,
        }}
      >
        <PilotExperienceInner />
      </PilotRuntimeProvider>
    </PilotErrorBoundary>
  );
}
