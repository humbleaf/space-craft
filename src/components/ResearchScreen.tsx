'use client';

import { useGameStore } from '@/lib/store';

export default function ResearchScreen() {
  const { technologies, playerId, empires, setScreen } = useGameStore();
  const player = empires.find(e => e.id === playerId);
  
  const categories = ['Computer', 'Construction', 'ForceField', 'Planetology', 'Propulsion', 'Weapon'] as const;
  const catColors: Record<typeof categories[number], string> = {
    Computer: '#06b6d4', Construction: '#f59e0b', ForceField: '#8b5cf6',
    Planetology: '#10b981', Propulsion: '#3b82f6', Weapon: '#ef4444',
  };

  return (
    <div className="w-full h-full bg-black flex flex-col" data-testid="research-screen">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h1 className="text-2xl text-cyan-400 font-bold">Research</h1>
        <button data-testid="back-btn" onClick={() => setScreen('galaxy')} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded">Back to Galaxy</button>
      </div>
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-3 gap-4">
          {categories.map((cat) => (
            <div key={cat} className="border border-gray-800 rounded-lg overflow-hidden">
              <div className="p-3 text-center font-bold text-sm" style={{ backgroundColor: catColors[cat] + '20', color: catColors[cat] }}>{cat}</div>
              <div className="p-2">
                {technologies.filter((t) => t.category === cat).sort((a, b) => a.level - b.level).map((tech) => {
                  const researched = player?.technologies.includes(tech.id);
                  return (
                    <div key={tech.id} data-testid={`tech-${tech.id}`}
                      className={`p-2 mb-1 rounded text-sm ${researched ? 'bg-green-900/20 border border-green-800 text-green-300' : 'bg-gray-900/50 border border-gray-800 text-gray-400'}`}
                    >
                      <div className="font-medium">{tech.name}</div>
                      <div className="text-xs mt-1">{tech.description}</div>
                      <div className="text-xs mt-1">Level {tech.level} • {tech.cost} RP {tech.researching && `• ${tech.progress}%`}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
