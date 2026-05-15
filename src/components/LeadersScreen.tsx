'use client';

import { useGameStore } from '@/lib/store';

export default function LeadersScreen() {
  const { leaders, empires, playerId, setScreen } = useGameStore();
  const player = empires.find(e => e.id === playerId);
  const playerLeaders = player?.leaders.map(lid => leaders.find(l => l.id === lid)).filter(Boolean) || [];

  return (
    <div className="w-full h-full bg-black flex flex-col" data-testid="leaders-screen">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h1 className="text-2xl text-amber-400 font-bold">Leaders</h1>
        <button data-testid="back-btn" onClick={() => setScreen('galaxy')} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded">Back to Galaxy</button>
      </div>
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {playerLeaders.map((leader) => (
            leader && (
              <div key={leader.id} data-testid={`leader-card-${leader.id}`} className="border border-gray-800 rounded-lg p-4 bg-gray-900/30">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-full bg-amber-900/40 flex items-center justify-center text-xl"><span></span></div>
                  <div>
                    <div className="font-bold">{leader.name}</div>
                    <div className="text-xs text-gray-500">{leader.race} • Level {leader.level}</div>
                  </div>
                </div>
                <div className="text-sm mb-2">
                  <div className="text-gray-500 text-xs mb-1">Skills</div>
                  {leader.skills.map((skill, i) => (
                    <div key={i} className="flex justify-between text-gray-300 mb-1">
                      <span>{skill.name}</span>
                      <span className="text-amber-400">+{skill.bonus}%</span>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-gray-500">XP: {leader.xp}/100</div>
                {leader.assignedTo ? (
                  <div className="mt-2 text-xs text-green-400">Assigned to: {leader.assignedTo}</div>
                ) : (
                  <div className="mt-2 text-xs text-gray-500">Unassigned</div>
                )}
              </div>
            )
          ))}
        </div>
        {playerLeaders.length === 0 && (
          <div className="text-center text-gray-500 mt-20">
            <p className="text-xl">No leaders available</p>
          </div>
        )}
      </div>
    </div>
  );
}
