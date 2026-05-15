'use client';

import { useGameStore } from '@/lib/store';
import TechTreeView from '@/components/TechTreeView';

export default function ResearchScreen() {
  const {
    technologies,
    playerId,
    empires,
    setScreen,
    startResearch,
    cancelResearch,
  } = useGameStore();

  const player = empires.find((e: any) => e.id === playerId);
  const researchedIds = player?.technologies || [];
  const rpAvailable = player?.rpPool ?? player?.researchPoints ?? 0;

  // RP per second is calculated globally in store tickResearch
  const rpPerSecond = 0.5;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950 flex flex-col" data-testid="research-screen">
      <TechTreeView
        technologies={technologies}
        researchedIds={researchedIds}
        onStartResearch={startResearch}
        onCancelResearch={cancelResearch}
        rpAvailable={rpAvailable}
        rpPerSecond={rpPerSecond}
        onClose={() => setScreen('galaxy')}
      />
    </div>
  );
}
