'use client';

import { useState } from 'react';
import { useGameStore } from '@/lib/store';
import { ShipDesign } from '@/lib/types';
import SolarSystemViewer from './SolarSystemViewer';

export default function FleetPanel() {
  const {
    ships, empires, playerId, systems, selectedShip, selectedShips, selectShip,
    setShipDestination, buildShip, shipDesigns, viewedSystem, setViewedSystem,
    discoveredSystems, enterPilotMode,
  } = useGameStore();

  const safeShips = ships ?? [];
  const safeSystems = systems ?? [];

  const player = empires.find(e => e.id === playerId);
  const [tab, setTab] = useState<'ships' | 'build' | 'system'>('ships');
  const [selectedDesignId, setSelectedDesignId] = useState<string | null>(null);
  const [selectedColonyId, setSelectedColonyId] = useState<string | null>(null);

  const playerShips = safeShips.filter(s => s.owner === playerId);
  const ownedPlanets = (() => {
    const list: { sysName: string; planet: any }[] = [];
    for (const pid of player?.planets || []) {
      for (const sys of safeSystems) {
        const p = sys.planets.find((pl: any) => pl.id === pid);
        if (p) list.push({ sysName: sys.name, planet: p });
      }
    }
    return list;
  })();

  const underConstruction: { itemId: string; designId: string; planetName: string; sysName: string; bcInvested: number; bcTotal: number; totalTurns: number }[] = [];
  for (const { planet } of ownedPlanets) {
    for (const item of planet.buildQueue || []) {
      underConstruction.push({
        itemId: item.id,
        designId: item.designId,
        planetName: planet.name,
        sysName: planet.starId,
        bcInvested: item.bcInvested,
        bcTotal: item.bcTotal,
        totalTurns: item.totalTurns,
      });
    }
  }

  const getDesign = (id: string): ShipDesign | undefined => shipDesigns?.find((d: any) => d.id === id);

  const selectedShipData = safeShips.find(s => s.id === selectedShip);
  const shipLocation = selectedShipData && safeSystems.find(sys =>
    Math.abs(sys.x - selectedShipData.x) < 0.5 &&
    Math.abs(sys.y - selectedShipData.y) < 0.5 &&
    Math.abs(sys.z - selectedShipData.z) < 0.5
  );

  return (
    <div className="absolute right-0 top-10 bottom-[15vh] bg-gray-900/90 border-l border-gray-700 flex flex-col pointer-events-auto z-10"
         style={{ width: '320px' }} data-testid="fleet-panel">

      {/* Header */}
      <div className="p-3 border-b border-gray-700 bg-gray-800/50">
        <h2 className="text-lg font-bold text-purple-300">Fleet Command</h2>
        <div className="flex gap-1 mt-2">
          <button onClick={() => setTab('ships')}
            className={`flex-1 py-1 px-2 text-xs rounded transition ${tab === 'ships' ? 'bg-purple-700 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
            Ships ({playerShips.length})
          </button>
          <button onClick={() => setTab('build')}
            className={`flex-1 py-1 px-2 text-xs rounded transition ${tab === 'build' ? 'bg-purple-700 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
            Build
          </button>
          <button onClick={() => setTab('system')}
            className={`flex-1 py-1 px-2 text-xs rounded transition ${tab === 'system' ? 'bg-purple-700 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}>
            System
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">

        {tab === 'ships' && (
          <div className="space-y-2">
            {underConstruction.length > 0 && (
              <div className="mb-3">
                <div className="text-xs font-bold text-blue-300 mb-2 uppercase tracking-wider">Under Construction</div>
                <div className="space-y-2">
                  {underConstruction.map(item => {
                    const design = getDesign(item.designId);
                    const pct = item.bcTotal > 0 ? (item.bcInvested / item.bcTotal) * 100 : 0;
                    const estTurns = item.totalTurns > 0 ? Math.ceil((1 - pct/100) * item.totalTurns) : 0;
                    return (
                      <div key={item.itemId} className="bg-black/40 rounded p-2.5 border border-gray-800">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-bold text-white">{design?.name || item.designId}</span>
                          <span className="text-[10px] text-gray-400 font-mono">{Math.round(item.bcInvested)}/{item.bcTotal} BC</span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden mb-1">
                          <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: `${Math.min(pct, 100)}%` }} />
                        </div>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-gray-500">{pct.toFixed(1)}%</span>
                          <span className="text-yellow-400">~{estTurns} turn{estTurns !== 1 ? 's' : ''}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {playerShips.length === 0 ? (
              <div className="text-center text-gray-500 text-sm py-4">No ships in fleet yet.</div>
            ) : (
              playerShips.map(ship => {
                const loc = safeSystems.find(sys =>
                  Math.abs(sys.x - ship.x) < 0.5 &&
                  Math.abs(sys.y - ship.y) < 0.5 &&
                  Math.abs(sys.z - ship.z) < 0.5
                );
                return (
                  <div key={ship.id} onClick={() => selectShip(ship.id)}
                    className={`border rounded p-2 cursor-pointer transition ${selectedShip === ship.id ? 'border-purple-400 bg-purple-900/30' : 'border-gray-700 bg-gray-800/30 hover:border-gray-600'}`}>
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-sm text-white">{ship.name}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        ship.status === 'moving' ? 'bg-blue-900/50 text-blue-300' :
                        ship.status === 'idle' ? 'bg-green-900/50 text-green-300' :
                        'bg-gray-700 text-gray-400'
                      }`}>
                        {ship.status === 'moving' ? `ETA ${ship.eta}` : ship.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">{loc ? `At ${loc.name}` : `Coords: [${ship.x.toFixed(1)}, ${ship.y.toFixed(1)}]`}</div>
                    <div className="flex gap-2 mt-1 text-xs">
                      <span className="text-red-400">HP {ship.hp}/{ship.maxHp}</span>
                      <span className="text-cyan-400">Shields {ship.shields}/{ship.maxShields}</span>
                      <span className="text-yellow-400">XP {ship.experience}</span>
                    </div>
                  </div>
                );
              })
            )}

            {selectedShipData && (
              <div className="border border-yellow-700/50 bg-yellow-900/10 rounded p-3 mt-3">
                <h3 className="text-sm font-bold text-yellow-300 mb-2">Assign Mission: {selectedShipData.name}</h3>
                <button
                  type="button"
                  data-testid="fleet-pilot-btn"
                  disabled={selectedShipData.status === 'moving'}
                  onClick={() => enterPilotMode(selectedShipData.id)}
                  className="w-full mb-2 py-2 bg-cyan-900/40 hover:bg-cyan-800/50 border border-cyan-700/50 text-cyan-200 text-xs font-bold rounded disabled:opacity-40"
                >
                  ▶ Pilot Ship
                </button>
                {selectedShipData.status === 'moving' ? (
                  <div className="text-xs text-gray-400 mb-2">
                    <span className="text-blue-400">Moving</span> to{' '}
                    {safeSystems.find(s => s.id === selectedShipData.destination)?.name || 'unknown'}
                    <span className="text-blue-300 ml-2">(ETA {selectedShipData.eta})</span>
                    <button onClick={() => setShipDestination(selectedShipData.id, null)}
                      className="ml-2 text-red-400 hover:text-red-300 underline text-xs">Cancel</button>
                  </div>
                ) : (
                  <div className="text-xs text-gray-500 mb-2">Status: <span className="text-green-400">Ready</span> at {shipLocation?.name || 'unknown'}</div>
                )}
                {selectedShipData.status !== 'moving' && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Select destination:</p>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {safeSystems.map(sys => {
                        if (sys.id === shipLocation?.id) return null;
                        const dx = sys.x - selectedShipData.x;
                        const dy = sys.y - selectedShipData.y;
                        const dz = sys.z - selectedShipData.z;
                        const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
                        const design = getDesign(selectedShipData.designId);
                        const speed = design?.speed || 3;
                        const eta = Math.ceil(dist / speed);
                        return (
                          <button key={sys.id} onClick={() => setShipDestination(selectedShipData.id, sys.id)}
                            className="w-full text-left px-2 py-1 rounded text-xs border border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white transition">
                            <div className="flex justify-between">
                              <span>{sys.name}</span>
                              <span className="text-gray-500">ETA {eta}</span>
                            </div>
                            <div className="text-gray-600 text-xs">{sys.planets.length} planets</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'build' && (
          <div className="space-y-2">
            {ownedPlanets.length === 0 ? (
              <div className="text-center text-gray-500 text-sm py-4">No colonies to build at.</div>
            ) : (
              <div className="space-y-2">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Build at colony:</label>
                  <div className="space-y-1">
                    {ownedPlanets.map(({ planet }) => {
                      const selected = selectedColonyId === planet.id;
                      return (
                        <button key={planet.id} type="button"
                          onClick={() => { setSelectedColonyId(selected ? null : planet.id); setSelectedDesignId(null); }}
                          className={`w-full text-left px-2 py-1.5 rounded text-xs transition ${selected ? 'border border-purple-500 bg-purple-900/30 text-white' : 'border border-gray-700 text-gray-300 hover:border-gray-600'}`}>
                          <span className="font-bold">{planet.name}</span>
                          <div className="text-gray-500">Pop {planet.population}/{planet.maxPopulation} &bull; Factories {planet.factories}/{planet.maxFactories}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {selectedColonyId && (
                  <div>
                    <label className="text-xs text-gray-400 block mb-1">Select design:</label>
                    <div className="space-y-1">
                      {shipDesigns?.map((design: ShipDesign) => (
                        <button key={design.id} type="button"
                          onClick={() => setSelectedDesignId(design.id)}
                          className={`w-full text-left px-2 py-1.5 rounded text-xs transition ${selectedDesignId === design.id ? 'border border-purple-500 bg-purple-900/30 text-white' : 'border border-gray-700 text-gray-300 hover:border-gray-600'}`}>
                          <div className="flex justify-between">
                            <span className="font-bold">{design.name}</span>
                            <span className="text-yellow-400">{design.cost} BC</span>
                          </div>
                          <div className="text-gray-500">{design.role} &bull; Speed {design.speed} &bull; Hull {design.hullPoints}</div>
                        </button>
                      )) || <div className="text-xs text-gray-500">No ship designs available.</div>}
                    </div>
                  </div>
                )}
                {selectedColonyId && selectedDesignId && (
                  <button type="button" onClick={() => { buildShip(selectedColonyId!, selectedDesignId!); setSelectedDesignId(null); }}
                    className="w-full py-2 bg-green-700 hover:bg-green-600 text-white font-bold rounded text-sm transition">
                    Build Ship
                  </button>
                )}
                {selectedColonyId && (() => {
                  const selectedPlanet = ownedPlanets.find(({ planet }) => planet.id === selectedColonyId)?.planet;
                  if (!selectedPlanet?.buildQueue?.length) return null;
                  return (
                    <div className="mt-3 space-y-2">
                      <div className="text-xs font-bold text-blue-300 mb-1">Queued at {selectedPlanet.name}:</div>
                      {selectedPlanet.buildQueue.map((item: any) => {
                        const design = getDesign(item.designId);
                        const pct = item.bcTotal > 0 ? (item.bcInvested / item.bcTotal) * 100 : 0;
                        const estTurns = item.totalTurns > 0 ? Math.ceil((1 - pct/100) * item.totalTurns) : 0;
                        return (
                          <div key={item.id} className="bg-black/40 rounded p-2 border border-gray-800">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-xs font-bold text-white">{design?.name || item.designId}</span>
                              <span className="text-[10px] text-gray-400 font-mono">{Math.round(item.bcInvested)}/{item.bcTotal} BC</span>
                            </div>
                            <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                              <div className="h-full bg-green-500 rounded-full transition-all duration-500" style={{ width: `${Math.min(pct, 100)}%` }} />
                            </div>
                            <div className="flex justify-between text-[10px] mt-1">
                              <span className="text-gray-500">{pct.toFixed(1)}%</span>
                              <span className="text-yellow-400">~{estTurns} turn{estTurns !== 1 ? 's' : ''}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {tab === 'system' && (
          <div className="space-y-2">
            <div className="text-xs text-gray-400 mb-1">Discovered Systems:</div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {safeSystems.filter(s => (discoveredSystems ?? []).includes(s.id)).map(sys => (
                <button key={sys.id} onClick={() => setViewedSystem(sys.id)}
                  className={`w-full text-left px-2 py-1 rounded text-xs transition ${viewedSystem === sys.id ? 'border border-yellow-500 bg-yellow-900/30 text-white' : 'border border-gray-700 text-gray-300 hover:border-gray-600'}`}>
                  <span className="font-bold">{sys.name}</span>
                  <span className="text-gray-500 ml-1">{sys.planets.length}p</span>
                </button>
              ))}
              {(discoveredSystems ?? []).length === 0 && (
                <div className="text-gray-600 text-xs">No systems visited yet.</div>
              )}
            </div>
            {viewedSystem && (
              <div className="mt-3">
                <div className="text-xs font-bold text-yellow-300 mb-2">{safeSystems.find(s => s.id === viewedSystem)?.name}</div>
                <SolarSystemViewer systemId={viewedSystem} />
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
