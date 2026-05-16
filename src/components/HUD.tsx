'use client';

import { useState } from 'react';
import { useGameStore } from '@/lib/store';
import FleetPanel from './FleetPanel';

export default function HUD() {
  const { turn, empires, playerId, screen, setScreen, selectedSystem, systems, nextTurn, saveGame } = useGameStore();
  const [showEmpires, setShowEmpires] = useState(false);
  const [showSide, setShowSide] = useState(true);
  const player = empires.find((e: any) => e.id === playerId);
  const selectedSys = systems.find((s: any) => s.id === selectedSystem);

  const screens = [
    { id: 'galaxy', label: 'Galaxy', icon: 'G' },
    { id: 'colony', label: 'Colony', icon: 'C' },
    { id: 'research', label: 'Research', icon: 'R' },
    { id: 'ship-design', label: 'Design', icon: 'D' },
    { id: 'fleet', label: 'Fleet', icon: 'F' },
    { id: 'diplomacy', label: 'Diplomacy', icon: 'X' },
    { id: 'leaders', label: 'Leaders', icon: 'L' },
  ] as const;

  return (
    <div className="absolute inset-0 flex flex-col pointer-events-none" data-testid="hud-container">
      {/* Top Bar - fixed height */}
      <div className="h-10 flex-shrink-0 bg-black/85 border-b border-blue-800/40 flex items-center px-3 gap-4 pointer-events-auto z-20">
        <div className="flex items-center gap-2">
          <span className="text-blue-400 font-bold text-sm">M<sup>3</sup></span>
          <span className="text-gray-400 text-xs">Space Craft</span>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="text-yellow-400">Year: <span className="font-mono">{3500 + turn}</span></div>
          {player && (
            <>
              <div className="text-green-400">Credits: <span className="font-mono">{Math.round(player.credits * 10) / 10}</span> (<span className="font-mono text-green-300">+{player.bcPerTurn}</span>/sec)</div>
              <div className="text-cyan-400">RP: <span className="font-mono">{Math.round((player.rpPool || 0) * 10) / 10}</span> (<span className="font-mono text-cyan-300">+{player.researchPoints}</span>/sec)</div>
              <div className="text-purple-400">Planets: <span className="font-mono">{player.planets.length}</span></div>
            </>
          )}
        </div>
        <button
          data-testid="end-turn-btn"
          onClick={nextTurn}
          className="ml-auto px-4 py-1 bg-blue-900/60 hover:bg-blue-800/80 border border-blue-700 text-blue-200 text-sm rounded transition"
        >
          End Turn
        </button>
        <button
          data-testid="save-game-btn"
          onClick={() => {
            const json = saveGame();
            if (json) {
              alert('Game saved!');
            } else {
              alert('Failed to save game');
            }
          }}
          className="ml-2 px-3 py-1 bg-green-900/40 hover:bg-green-800/60 border border-green-700/50 text-green-300 text-sm rounded transition"
        >
          Save
        </button>
      </div>

      {/* Middle area - game content goes here */}
      <div className="flex-1 min-h-0 relative">
        {/* Right Panel - collapsible */}
        {selectedSys && showSide && screen === 'galaxy' && (
          <div className="absolute top-0 right-0 bottom-0 w-64 bg-black/90 border-l border-blue-900/50 pointer-events-auto overflow-y-auto">
            <div className="p-3">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-blue-300 font-bold">{selectedSys.name}</h2>
                <button onClick={() => setShowSide(false)} className="text-gray-500 hover:text-gray-300 text-xs">Close</button>
              </div>
              <div className="text-gray-500 text-xs mb-3">
                {selectedSys.planets.length} planets {selectedSys.nebulaType && `• ${selectedSys.nebulaType} Nebula`}
              </div>
              {selectedSys.planets.map((planet: any) => {
                const isOwned = planet.owner === playerId;
                return (
                  <div
                    key={planet.id}
                    onClick={() => useGameStore.getState().selectPlanet(planet.id)}
                    className="mb-2 p-2 rounded cursor-pointer bg-white/5 hover:bg-white/10 border border-gray-800"
                  >
                    <div className="flex justify-between items-start">
                      <span className="text-sm font-medium">{planet.name}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${isOwned ? 'bg-green-900/60 text-green-300' : 'bg-gray-800 text-gray-400'}`}>
                        {isOwned ? 'Owned' : 'Unclaimed'}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">{planet.type} • {planet.size} • {planet.richness}</div>
                    {isOwned && (
                      <>
                        <div className="mt-1 text-xs space-y-0.5">
                          <div className="flex justify-between text-gray-300">
                            <span>Pop</span><span>{Math.round(planet.population * 10) / 10}/{planet.maxPopulation}</span>
                          </div>
                          <div className="flex justify-between text-gray-300">
                            <span>Factories</span><span>{planet.factories}/{planet.maxFactories}</span>
                          </div>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); useGameStore.getState().enterPlanetView(planet.id); }}
                          className="mt-2 w-full py-1 bg-emerald-900/60 hover:bg-emerald-800/80 border border-emerald-700/50 text-emerald-300 text-[10px] rounded transition"
                        >
                          Planet Surface
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Side panel collapsed toggle */}
        {selectedSys && !showSide && screen === 'galaxy' && (
          <button
            onClick={() => setShowSide(true)}
            className="absolute top-2 right-2 pointer-events-auto px-2 py-1 bg-black/80 border border-blue-900/50 text-blue-300 text-xs rounded"
          >
            System Info
          </button>
        )}

        {/* If empires overlay requested (not galaxy screen) */}
        {/* Fleet Panel - shown on galaxy screen */}
        {screen === 'galaxy' && <FleetPanel />}

        {showEmpires && (
          <div className="absolute bottom-2 left-2 bg-black/90 border border-blue-900/50 rounded pointer-events-auto p-3 max-w-xs">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-gray-400 text-xs uppercase">Empires</h3>
              <button onClick={() => setShowEmpires(false)} className="text-gray-500 hover:text-gray-300 text-xs">X</button>
            </div>
            {empires.map((empire: any) => (
              <div key={empire.id} className="flex items-center gap-2 py-1">
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: empire.color }} />
                <span className="text-xs">{empire.name}</span>
                <span className="text-xs text-gray-600 ml-auto">{empire.planets.length}P</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Panel - fixed height, max 20vh roughly = h-32 */}
      <div className="h-[15vh] min-h-[72px] max-h-[140px] flex-shrink-0 bg-black/90 border-t border-blue-900/50 flex items-stretch pointer-events-auto">
        {/* Nav buttons */}
        <div className="flex items-center justify-center gap-[2px] px-2 border-r border-gray-800 flex-shrink-0">
          {screens.map((s) => (
            <button
              key={s.id}
              data-testid={`nav-${s.id}`}
              onClick={() => setScreen(s.id as any)}
              className={`h-[calc(100%-8px)] my-1 px-3 py-1 rounded text-sm font-medium transition flex flex-col items-center justify-center ${
                screen === s.id
                  ? 'bg-blue-900/80 text-blue-200 border border-blue-600'
                  : 'bg-transparent text-gray-500 hover:text-gray-300 hover:bg-white/5'
              }`}
            >
              <span className="text-[10px] opacity-60 leading-none mb-0.5">{s.icon}</span>
              <span className="text-xs">{s.label}</span>
            </button>
          ))}
        </div>

        {/* Empire summary bar */}
        <div className="flex-1 flex items-center gap-4 px-4 overflow-x-auto">
          {empires.map((empire: any) => (
            <div key={empire.id} className="flex items-center gap-2 flex-shrink-0">
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: empire.color }} />
              <div>
                <div className="text-xs font-medium text-gray-300">{empire.name}</div>
                <div className="text-[10px] text-gray-500">{empire.race} • {empire.planets.length} planets • {empire.government}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
