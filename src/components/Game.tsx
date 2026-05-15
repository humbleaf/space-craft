'use client';

import dynamic from 'next/dynamic';
import { useGameStore } from '@/lib/store';
import HUD from '@/components/HUD';
import MainMenu from '@/components/MainMenu';

const GalaxyView = dynamic(() => import('@/components/GalaxyView'), { ssr: false });
const ResearchScreen = dynamic(() => import('@/components/ResearchScreen'), { ssr: false });
const ColonyScreen = dynamic(() => import('@/components/ColonyScreen'), { ssr: false });
const ShipDesignScreen = dynamic(() => import('@/components/ShipDesignScreen'), { ssr: false });
const FleetScreen = dynamic(() => import('@/components/FleetScreen'), { ssr: false });
const DiplomacyScreen = dynamic(() => import('@/components/DiplomacyScreen'), { ssr: false });
const LeadersScreen = dynamic(() => import('@/components/LeadersScreen'), { ssr: false });
const PlanetView = dynamic(() => import('@/components/PlanetView'), { ssr: false });

export default function Game() {
  const { screen, gameStarted } = useGameStore();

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
      <HUD />
    </div>
  );
}
