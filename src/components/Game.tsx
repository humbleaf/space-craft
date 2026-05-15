'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useGameStore } from '@/lib/store';
import HUD from '@/components/HUD';
import MainMenu from '@/components/MainMenu';
import ToastContainer from '@/components/ToastContainer';

const GalaxyView = dynamic(() => import('@/components/GalaxyView'), { ssr: false });
const ResearchScreen = dynamic(() => import('@/components/ResearchScreen'), { ssr: false });
const ColonyScreen = dynamic(() => import('@/components/ColonyScreen'), { ssr: false });
const ShipDesignScreen = dynamic(() => import('@/components/ShipDesignScreen'), { ssr: false });
const FleetScreen = dynamic(() => import('@/components/FleetScreen'), { ssr: false });
const DiplomacyScreen = dynamic(() => import('@/components/DiplomacyScreen'), { ssr: false });
const LeadersScreen = dynamic(() => import('@/components/LeadersScreen'), { ssr: false });
const PlanetView = dynamic(() => import('@/components/PlanetView'), { ssr: false });
const PilotView = dynamic(() => import('@/components/PilotExperience'), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black text-cyan-400/80 text-sm">
      Loading pilot mode…
    </div>
  ),
});

export default function Game() {
  const screen = useGameStore((s) => s.screen);
  const gameStarted = useGameStore((s) => s.gameStarted);
  const tickResearch = useGameStore((s) => s.tickResearch);
  const tickEconomy = useGameStore((s) => s.tickEconomy);
  const tickBuildings = useGameStore((s) => s.tickBuildings);

  // Global 1-second heartbeat: economy + research progress
  useEffect(() => {
    if (!gameStarted) return;
    const interval = setInterval(() => {
      tickEconomy(1);
      tickResearch(1);
    }, 1000);
    return () => clearInterval(interval);
  }, [gameStarted, tickEconomy, tickResearch]);

  // Global 100ms heartbeat: building progress ticks even when not in planet view
  useEffect(() => {
    if (!gameStarted) return;
    const interval = setInterval(() => {
      tickBuildings(0.1); // 100ms = 0.1s
    }, 100);
    return () => clearInterval(interval);
  }, [gameStarted, tickBuildings]);

  if (!gameStarted) {
    return <MainMenu />;
  }

  return (
    <div className="w-screen h-screen bg-black overflow-hidden relative" data-testid="game-container">
      {screen === 'galaxy' && <GalaxyView />}
      {screen === 'research' && <ResearchScreen />}
      {screen === 'colony' && <ColonyScreen />}
      {screen === 'ship-design' && <ShipDesignScreen />}
      {screen === 'fleet' && <FleetScreen />}
      {screen === 'diplomacy' && <DiplomacyScreen />}
      {screen === 'leaders' && <LeadersScreen />}
      {screen === 'planet-view' && <PlanetView />}
      {screen === 'pilot' && <PilotView />}
      {screen !== 'pilot' && <HUD />}
      <ToastContainer />
    </div>
  );
}
