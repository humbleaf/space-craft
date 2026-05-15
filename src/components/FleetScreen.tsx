'use client';

import { useGameStore } from '@/lib/store';

export default function FleetScreen() {
  const { ships, empires, playerId, setScreen } = useGameStore();
  const player = empires.find(e => e.id === playerId);
  const playerShips = ships.filter(s => s.owner === playerId);

  return (
    <div className="w-full h-full bg-black flex flex-col" data-testid="fleet-screen">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h1 className="text-2xl text-purple-400 font-bold">Fleet</h1>
        <button data-testid="back-btn" onClick={() => setScreen('galaxy')} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded">Back to Galaxy</button>
      </div>
      <div className="flex-1 p-6 overflow-y-auto">
        {playerShips.length === 0 ? (
          <div className="text-center text-gray-500 mt-20">
            <p className="text-xl mb-2">No ships in your fleet</p>
            <p className="text-sm">Build ships at the Ship Design screen first</p>
          </div>
        ) : (
          <div className="space-y-2">
            {playerShips.map((ship) => (
              <div key={ship.id} data-testid={`ship-row-${ship.id}`} className="border border-gray-800 rounded-lg p-4 bg-gray-900/30 flex items-center gap-4">
                <div className="w-12 h-12 rounded bg-gray-800 flex items-center justify-center text-2xl"></div>
                <div className="flex-1">
                  <div className="font-bold">{ship.name}</div>
                  <div className="text-xs text-gray-500">HP: {ship.hp}/{ship.maxHp} • Shields: {ship.shields}/{ship.maxShields} • XP: {ship.experience}</div>
                </div>
                <div className="text-sm text-right">
                  <div className="text-gray-400">Position</div>
                  <div className="font-mono text-xs">[{ship.x.toFixed(1)}, {ship.y.toFixed(1)}, {ship.z.toFixed(1)}]</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
