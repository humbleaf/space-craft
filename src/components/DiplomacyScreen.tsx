'use client';

import { useGameStore } from '@/lib/store';

export default function DiplomacyScreen() {
  const { empires, playerId, setScreen } = useGameStore();
  const player = empires.find(e => e.id === playerId);

  const relationLabels = [
    { min: 80, label: 'Allied', color: '#22c55e' },
    { min: 40, label: 'Friendly', color: '#10b981' },
    { min: 10, label: 'Cordial', color: '#84cc16' },
    { min: -10, label: 'Neutral', color: '#6b7280' },
    { min: -40, label: 'Tense', color: '#f59e0b' },
    { min: -80, label: 'Hostile', color: '#ef4444' },
    { min: -100, label: 'At War', color: '#dc2626' },
  ];

  function getRelation(empireId: string) {
    const score = player?.relations[empireId] ?? 0;
    for (const r of relationLabels) {
      if (score >= r.min) return r;
    }
    return relationLabels[relationLabels.length - 1];
  }

  return (
    <div className="w-full h-full bg-black flex flex-col" data-testid="diplomacy-screen">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h1 className="text-2xl text-pink-400 font-bold">Diplomacy</h1>
        <button data-testid="back-btn" onClick={() => setScreen('galaxy')} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded">Back to Galaxy</button>
      </div>
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {empires.filter(e => e.id !== playerId).map((empire) => {
            const rel = getRelation(empire.id);
            return (
              <div key={empire.id} data-testid={`diplomacy-card-${empire.id}`} className="border border-gray-800 rounded-lg p-4 bg-gray-900/30">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: empire.color }} />
                  <div>
                    <div className="font-bold">{empire.name}</div>
                    <div className="text-xs text-gray-500">{empire.race} • {empire.government}</div>
                  </div>
                  <span className="ml-auto text-xs px-2 py-1 rounded font-medium" style={{ backgroundColor: rel.color + '20', color: rel.color }}>{rel.label}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <div className="bg-black/40 p-2 rounded text-center">
                    <div className="text-gray-500 text-xs">Planets</div><div className="text-white font-mono">{empire.planets.length}</div>
                  </div>
                  <div className="bg-black/40 p-2 rounded text-center">
                    <div className="text-gray-500 text-xs">Personality</div><div className="text-white">{empire.personality}</div>
                  </div>
                  <div className="bg-black/40 p-2 rounded text-center">
                    <div className="text-gray-500 text-xs">Techs</div><div className="text-white font-mono">{empire.technologies.length}</div>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <button data-testid={`trade-${empire.id}`} className="flex-1 px-3 py-1.5 bg-blue-900/40 hover:bg-blue-900/60 border border-blue-800 text-blue-300 text-sm rounded transition">Trade</button>
                  <button data-testid={`treaty-${empire.id}`} className="flex-1 px-3 py-1.5 bg-purple-900/40 hover:bg-purple-900/60 border border-purple-800 text-purple-300 text-sm rounded transition">Treaty</button>
                  <button data-testid={`war-${empire.id}`} className="flex-1 px-3 py-1.5 bg-red-900/40 hover:bg-red-900/60 border border-red-800 text-red-300 text-sm rounded transition">Declare War</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
