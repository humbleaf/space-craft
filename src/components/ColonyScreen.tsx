'use client';

import { useState } from 'react';
import { useGameStore } from '@/lib/store';

export default function ColonyScreen() {
  const { empires, playerId, systems, setScreen, setPlanetSpending, previewPlanetSpending, buildShip, shipDesigns } = useGameStore();
  const player = empires.find((e: any) => e.id === playerId);
  const [selectedForDetail, setSelectedForDetail] = useState<string | null>(null);
  const [designToBuild, setDesignToBuild] = useState<string | null>(null);

  const ownedPlanets = player?.planets
    .map((pid: string) => {
      for (const sys of systems) {
        const p = sys.planets.find((pl: any) => pl.id === pid);
        if (p) return { planet: p, system: sys };
      }
      return null;
    })
    .filter(Boolean) || [];

  const typeColors: Record<string, string> = {
    Toxic: '#8b4513', Radiated: '#ff4500', Barren: '#8b7355', Desert: '#daa520',
    Tundra: '#b0c4de', Ocean: '#1e90ff', Terran: '#228b22', Gaia: '#00ff7f',
  };
  const statusColors: Record<string, string> = {
    'Growing': '#22c55e', Stable: '#eab308', Starving: '#ef4444',
  };

  function getDesignName(designId: string) {
    const d = shipDesigns?.find((d: any) => d.id === designId);
    return d?.name || designId;
  }

  function Slider({
    label, value, color, onChange,
  }: { label: string; value: number; color: string; onChange: (v: number) => void }) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-xs w-16 text-gray-400">{label}</span>
        <input
          type="range" min={0} max={100} value={value}
          onChange={(e) => onChange(parseInt(e.target.value))}
          className="flex-1 h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-current"
          style={{ accentColor: color }}
        />
        <span className="w-10 text-right text-xs font-mono" style={{ color }}>{value}%</span>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-black flex flex-col" data-testid="colony-screen">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between h-14 flex-shrink-0">
        <h1 className="text-2xl text-green-400 font-bold">Colonies ({player?.planets.length || 0})</h1>
        <div className="text-sm text-gray-400">
          Total Income: <span className="text-yellow-300 font-mono">{Math.round((player?.bcPerTurn || 0) * 10) / 10} BC/turn</span>
          <span className="mx-3">|</span>
          Total Research: <span className="text-cyan-300 font-mono">{Math.round((player?.researchPoints || 0) * 10) / 10} RP/turn</span>
        </div>
        <button data-testid="back-btn" onClick={() => setScreen('galaxy')} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded">Back</button>
      </div>

      <div className="flex-1 p-6 overflow-y-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {ownedPlanets.map((item: any) => {
            if (!item) return null;
            const { planet, system } = item;
            const isExpanded = selectedForDetail === planet.id;
            const preview = previewPlanetSpending(planet.id, planet.ecoSpending, planet.indSpending, planet.resSpending);
            const designs = shipDesigns || [];

            return (
              <div
                key={planet.id}
                data-testid={`colony-card-${planet.id}`}
                className={`border rounded-lg p-4 transition ${isExpanded ? 'border-green-600 bg-gray-900/60' : 'border-gray-800 bg-gray-900/30'}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full flex-shrink-0" style={{ backgroundColor: typeColors[planet.type] || '#888' }} />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold truncate">{planet.name}</div>
                    <div className="text-xs text-gray-500">{system.name} • {planet.type} • {planet.size} • {planet.richness}</div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    {preview && (
                      <span
                        className="text-xs px-2 py-0.5 rounded font-medium"
                        style={{ backgroundColor: statusColors[preview.status] + '20', color: statusColors[preview.status] }}
                      >
                        {preview.status}
                      </span>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelectedForDetail(isExpanded ? null : planet.id); }}
                      className={`text-[10px] px-2 py-0.5 rounded border transition ${
                        isExpanded
                          ? 'border-green-700 text-green-300 bg-green-900/30'
                          : 'border-gray-700 text-gray-400 hover:text-gray-300 hover:border-gray-500'
                      }`}
                    >
                      {isExpanded ? 'Collapse' : 'Expand'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-sm mb-3">
                  <div className="bg-black/40 p-2 rounded text-center">
                    <div className="text-gray-500 text-xs">Pop</div>
                    <div className="text-white font-mono">{Math.round(planet.population * 10) / 10}/{planet.maxPopulation}</div>
                  </div>
                  <div className="bg-black/40 p-2 rounded text-center">
                    <div className="text-gray-500 text-xs">Factories</div>
                    <div className="text-white font-mono">{planet.factories}/{planet.maxFactories}</div>
                  </div>
                  <div className="bg-black/40 p-2 rounded text-center">
                    <div className="text-gray-500 text-xs">Prod</div>
                    <div className="text-yellow-300 font-mono">{Math.round(planet.production * 10) / 10}</div>
                  </div>
                  <div className="bg-black/40 p-2 rounded text-center">
                    <div className="text-gray-500 text-xs">Income</div>
                    <div className="text-green-300 font-mono">
                      {preview ? Math.round(preview.income * 10) / 10 : 0}
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-gray-800 space-y-4">
                    <div className="grid grid-cols-3 gap-2 text-xs text-center mb-2">
                      <div>
                        <div className="text-gray-500">Food</div>
                        <div className="text-emerald-400 font-mono">{preview ? Math.round(preview.food * 10) / 10 : 0}</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Research</div>
                        <div className="text-cyan-400 font-mono">{preview ? Math.round(preview.research * 10) / 10 : 0} RP</div>
                      </div>
                      <div>
                        <div className="text-gray-500">Production</div>
                        <div className="text-orange-300 font-mono">{preview ? Math.round(preview.production * 10) / 10 : 0}</div>
                      </div>
                    </div>

                    <Slider
                      label="Ecology"
                      value={planet.ecoSpending}
                      color="#10b981"
                      onChange={(v) => {
                        setPlanetSpending(planet.id, v, planet.indSpending, planet.resSpending);
                      }}
                    />
                    <Slider
                      label="Industry"
                      value={planet.indSpending}
                      color="#f59e0b"
                      onChange={(v) => {
                        setPlanetSpending(planet.id, planet.ecoSpending, v, planet.resSpending);
                      }}
                    />
                    <Slider
                      label="Research"
                      value={planet.resSpending}
                      color="#06b6d4"
                      onChange={(v) => {
                        setPlanetSpending(planet.id, planet.ecoSpending, planet.indSpending, v);
                      }}
                    />

                    <div className="text-xs text-gray-500 mt-2">
                      Shield: {planet.shield} • Missile Bases: {planet.missileBases}
                      {planet.hasStargate && ' • Stargate'}
                      {planet.hasScanner && ' • Scanner'}
                    </div>

                    <button
                      onClick={() => useGameStore.getState().enterPlanetView(planet.id)}
                      className="mt-2 w-full py-1.5 bg-emerald-800/60 hover:bg-emerald-700/80 border border-emerald-700/60 text-emerald-200 text-xs rounded transition"
                    >
                      Planet Surface
                    </button>

                    {/* ===== BUILD QUEUE ===== */}
                    <div className="mt-4 pt-4 border-t border-gray-800">
                      <div className="font-bold text-sm mb-2 text-blue-300">Build Queue</div>
                      
                      {planet.buildQueue && planet.buildQueue.length > 0 ? (
                        <div className="space-y-3">
                          {planet.buildQueue.map((item: any) => {
                            const designName = getDesignName(item.designId);
                            const pct = item.bcTotal > 0 ? (item.bcInvested / item.bcTotal) * 100 : 0;
                            const estTurns = item.totalTurns > 0 ? Math.ceil((1 - pct/100) * item.totalTurns) : 0;
                            
                            return (
                              <div key={item.id} className="bg-black/50 rounded p-3 border border-gray-800">
                                <div className="flex justify-between items-center mb-1">
                                  <span className="text-xs font-bold text-white">{designName}</span>
                                  <span className="text-xs text-gray-400 font-mono">{Math.round(item.bcInvested)}/{item.bcTotal} BC</span>
                                </div>
                                <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full bg-blue-500 rounded-full transition-all duration-500"
                                    style={{ width: `${Math.min(pct, 100)}%` }}
                                  />
                                </div>
                                <div className="flex justify-between text-[10px] mt-1">
                                  <span className="text-gray-500">{pct.toFixed(1)}% complete</span>
                                  <span className="text-yellow-400">~{estTurns} turn{estTurns !== 1 ? 's' : ''} left</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-xs text-gray-600 italic">No items in queue</div>
                      )}

                      <div className="mt-3 space-y-2">
                        <div className="text-xs text-gray-400 mb-1">Select design to build:</div>
                        <div className="space-y-1">
                          {designs.map((d: any) => {
                            const selected = designToBuild === d.id;
                            return (
                              <button
                                key={d.id}
                                type="button"
                                onClick={() => setDesignToBuild(selected ? null : d.id)}
                                className={`w-full text-left px-2 py-1.5 rounded text-xs transition ${
                                  selected
                                    ? 'border border-blue-500 bg-blue-900/30 text-white'
                                    : 'border border-gray-700 text-gray-300 hover:border-gray-600'
                                }`}
                              >
                                <div className="flex justify-between">
                                  <span className="font-bold">{d.name}</span>
                                  <span className="text-yellow-400">{d.cost} BC</span>
                                </div>
                                <div className="text-gray-500">{d.role} • Speed {d.speed} • Hull {d.hullPoints}</div>
                              </button>
                            );
                          })}
                        </div>
                        {designToBuild && (
                          <button
                            type="button"
                            onClick={() => {
                              buildShip(planet.id, designToBuild);
                              setDesignToBuild(null);
                            }}
                            className="w-full py-2 bg-blue-700 hover:bg-blue-600 text-white font-bold rounded text-sm transition"
                          >
                            Build Now
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
