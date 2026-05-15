'use client';

import { useState, useMemo, useCallback } from 'react';
import { Technology } from '@/lib/types';
import { getAvailableTechnologies } from '@/lib/tech-tree';

type TechStatus = 'researched' | 'available' | 'researching' | 'locked';

interface Props {
  technologies: Technology[];
  researchedIds: string[];
  onStartResearch: (techId: string) => void;
  onCancelResearch: (techId: string) => void;
  rpAvailable: number;
  rpPerSecond: number;
  onClose: () => void;
}

const CATEGORIES = [
  { id: 'Biology', label: '🔬 Biology', color: '#22c55e' },
  { id: 'Chemistry', label: '⚗️ Chemistry', color: '#a855f7' },
  { id: 'Engineering', label: '🔧 Engineering', color: '#eab308' },
  { id: 'Planetology', label: '🪨 Planetology', color: '#06b6d4' },
  { id: 'Astronomy', label: '🔭 Astronomy', color: '#6366f1' },
  { id: 'Propulsion', label: '🚀 Propulsion', color: '#f97316' },
  { id: 'Military', label: '🔫 Military', color: '#ef4444' },
  { id: 'Cybernetics', label: '💻 Cybernetics', color: '#14b8a6' },
  { id: 'Social', label: '🤝 Social', color: '#ec4899' },
] as const;

function getStatus(tech: Technology, researchedIds: string[]): TechStatus {
  if (researchedIds.indexOf(tech.id) !== -1) return 'researched';
  if (tech.researching) return 'researching';
  const completed: string[] = [...researchedIds];
  const avail = getAvailableTechnologies([tech], completed);
  if (avail.indexOf(tech) !== -1) return 'available';
  return 'locked';
}

export default function TechTreeView({
  technologies,
  researchedIds,
  onStartResearch,
  onCancelResearch,
  rpAvailable,
  rpPerSecond,
  onClose,
}: Props) {
  const [selectedTech, setSelectedTech] = useState<Technology | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | 'all'>('all');
  const [hoveredTech, setHoveredTech] = useState<string | null>(null);

  // Group techs by category + level
  const grouped = useMemo(() => {
    const map = new Map<string, Map<number, Technology[]>>();
    for (const cat of CATEGORIES) {
      map.set(cat.id, new Map());
    }
    for (const t of technologies) {
      const catMap = map.get(t.category);
      if (!catMap) continue;
      let arr = catMap.get(t.level);
      if (!arr) { arr = []; catMap.set(t.level, arr); }
      arr.push(t);
    }
    return map;
  }, [technologies]);

  const filteredTechs = useMemo(() => {
    if (activeCategory === 'all') return technologies;
    return technologies.filter((t) => t.category === activeCategory);
  }, [technologies, activeCategory]);

  const handleTechClick = useCallback((tech: Technology) => {
    setSelectedTech(tech);
  }, []);

  const statusClasses: Record<TechStatus, string> = {
    researched: 'bg-green-900/60 border-green-400 text-green-200 shadow-[0_0_10px_rgba(74,222,128,0.4)]',
    available: 'bg-blue-900/60 border-blue-400 text-blue-200 hover:shadow-[0_0_15px_rgba(96,165,250,0.6)] cursor-pointer',
    researching: 'bg-yellow-900/60 border-yellow-400 text-yellow-200 animate-pulse',
    locked: 'bg-slate-800/40 border-slate-700 text-slate-500 cursor-not-allowed grayscale',
  };

  const statusLabel: Record<TechStatus, string> = {
    researched: 'Researched',
    available: 'Available',
    researching: 'Researching...',
    locked: 'Locked',
  };

  return (
    <div className="fixed inset-0 bg-slate-950/95 z-50 flex flex-col text-slate-200 font-sans overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-slate-800 bg-slate-900/80">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold tracking-wide text-cyan-300">
            🔭 Research & Technology
          </h1>
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span className="px-2 py-0.5 bg-slate-800 rounded border border-slate-700">
              ⚡ {Math.floor(rpAvailable)} RP
            </span>
            <span className="px-2 py-0.5 bg-slate-800 rounded border border-slate-700">
              +{rpPerSecond.toFixed(1)} RP/sec
            </span>
            <span className="px-2 py-0.5 bg-slate-800 rounded border border-slate-700">
              🧪 {researchedIds.length} / {technologies.length} Researched
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-sm px-3 py-1 bg-slate-800 hover:bg-slate-700 rounded border border-slate-600 transition"
        >
          ✕ Close
        </button>
      </div>

      {/* Category Filters */}
      <div className="flex gap-1 px-4 py-2 border-b border-slate-800 overflow-x-auto bg-slate-900/50">
        <button
          onClick={() => setActiveCategory('all')}
          className={`px-3 py-1 rounded text-sm whitespace-nowrap transition ${
            activeCategory === 'all'
              ? 'bg-cyan-900/60 text-cyan-200 border border-cyan-500/50'
              : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
          }`}
        >
          🔭 All Branches
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3 py-1 rounded text-sm whitespace-nowrap transition ${
              activeCategory === cat.id
                ? 'text-white border'
                : 'bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700'
            }`}
            style={
              activeCategory === cat.id
                ? { backgroundColor: cat.color + '40', borderColor: cat.color }
                : undefined
            }
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Tech Grid */}
        <div className="flex-1 overflow-auto p-4">
          {activeCategory === 'all' ? (
            /* Show all categories in a multi-column layout */
            <div className="grid grid-cols-3 gap-4">
              {CATEGORIES.map((cat) => {
                const catMap = grouped.get(cat.id);
                if (!catMap) return null;
                const levels = Array.from(catMap.keys()).sort((a, b) => a - b);
                return (
                  <div key={cat.id} className="border border-slate-800 rounded-lg bg-slate-900/40 p-3">
                    <h3 className="text-sm font-bold mb-2" style={{ color: cat.color }}>
                      {cat.label}
                    </h3>
                    <div className="space-y-2">
                      {levels.map((lvl) => {
                        const techs = catMap.get(lvl) || [];
                        return (
                          <div key={lvl} className="space-y-1">
                            <div className="text-xs text-slate-500 font-mono">Level {lvl}</div>
                            {techs.map((tech) => {
                              const status = getStatus(tech, researchedIds);
                              return (
                                <button
                                  key={tech.id}
                                  onClick={() => handleTechClick(tech)}
                                  onMouseEnter={() => setHoveredTech(tech.id)}
                                  onMouseLeave={() => setHoveredTech(null)}
                                  className={`w-full text-left p-1.5 rounded border text-xs transition ${statusClasses[status]}`}
                                >
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm">{tech.icon}</span>
                                    <span className="font-medium truncate flex-1">{tech.name}</span>
                                    {status === 'researching' && (
                                      <div className="w-12 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                        <div
                                          className="h-full bg-yellow-400 transition-all duration-500"
                                          style={{ width: `${tech.progress}%` }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                  {hoveredTech === tech.id && status === 'available' && (
                                    <div className="text-[10px] text-blue-300 mt-0.5">
                                      ⚡ {tech.cost} RP
                                      {rpPerSecond > 0 && (
                                        <span className="ml-1 text-slate-400">~{Math.ceil(tech.cost / rpPerSecond)}s</span>
                                      )}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Single category focused view */
            <div className="max-w-2xl mx-auto">
              {(() => {
                const catMap = grouped.get(activeCategory);
                const catMeta = CATEGORIES.find((c) => c.id === activeCategory);
                if (!catMap || !catMeta) return null;
                const levels = Array.from(catMap.keys()).sort((a, b) => a - b);
                return (
                  <div>
                    <h2 className="text-lg font-bold mb-4" style={{ color: catMeta.color }}>
                      {catMeta.label} — {filteredTechs.length} Technologies
                    </h2>
                    <div className="space-y-3">
                      {levels.map((lvl) => {
                        const techs = catMap.get(lvl) || [];
                        return (
                          <div key={lvl} className="border border-slate-800 rounded-lg bg-slate-900/40 p-3">
                            <div className="text-xs text-slate-500 font-mono mb-2">Level {lvl}</div>
                            <div className="grid grid-cols-2 gap-2">
                              {techs.map((tech) => {
                                const status = getStatus(tech, researchedIds);
                                return (
                                  <button
                                    key={tech.id}
                                    onClick={() => handleTechClick(tech)}
                                    className={`p-2 rounded border text-left text-xs transition ${statusClasses[status]}`}
                                  >
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-base">{tech.icon}</span>
                                      <span className="font-medium">{tech.name}</span>
                                    </div>
                                    <div className="text-[10px] opacity-80 truncate">{tech.description}</div>
                                    {status === 'researching' && (
                                      <div className="mt-1.5">
                                        <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                          <div
                                            className="h-full bg-yellow-400 transition-all duration-500"
                                            style={{ width: `${tech.progress}%` }}
                                          />
                                        </div>
                                        <div className="text-[10px] text-yellow-300 mt-0.5">{Math.floor(tech.progress)}%</div>
                                      </div>
                                    )}
                                    {status === 'available' && (
                                      <div className="text-[10px] text-blue-300 mt-1">
                                        ⚡ {tech.cost} RP
                                        {rpPerSecond > 0 && (
                                          <span className="ml-1 text-slate-400">~{Math.ceil(tech.cost / rpPerSecond)}s</span>
                                        )}
                                      </div>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Detail Panel (Right Sidebar) */}
        {selectedTech && (
          <div className="w-80 border-l border-slate-800 bg-slate-900/90 p-4 overflow-y-auto">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-3xl">{selectedTech.icon}</span>
              <div>
                <h2 className="text-lg font-bold text-slate-100">{selectedTech.name}</h2>
                <div className="text-xs text-slate-400">
                  {selectedTech.category} — Level {selectedTech.level}
                </div>
              </div>
            </div>

            {/* Status Badge */}
            {(() => {
              const status = getStatus(selectedTech, researchedIds);
              const badgeColors: Record<TechStatus, string> = {
                researched: 'bg-green-900/60 text-green-300 border-green-600',
                available: 'bg-blue-900/60 text-blue-300 border-blue-600',
                researching: 'bg-yellow-900/60 text-yellow-300 border-yellow-600',
                locked: 'bg-slate-800 text-slate-500 border-slate-700',
              };
              return (
                <div className={`inline-block px-2 py-0.5 rounded text-xs border mb-3 ${badgeColors[status]}`}>
                  {statusLabel[status]}
                </div>
              );
            })()}

            <p className="text-sm text-slate-300 mb-4 leading-relaxed">
              {selectedTech.description}
            </p>

            {/* Prerequisites */}
            {selectedTech.prerequisites.length > 0 && (
              <div className="mb-3">
                <div className="text-xs font-bold text-slate-500 uppercase mb-1">Prerequisites</div>
                <div className="flex flex-wrap gap-1">
                  {selectedTech.prerequisites.map((preId) => {
                    const pre = technologies.find((t) => t.id === preId);
                    const isDone = researchedIds.indexOf(preId) !== -1;
                    return (
                      <span
                        key={preId}
                        className={`text-xs px-1.5 py-0.5 rounded border ${
                          isDone
                            ? 'bg-green-900/30 text-green-400 border-green-800'
                            : 'bg-slate-800 text-slate-500 border-slate-700'
                        }`}
                      >
                        {pre ? `${pre.icon} ${pre.name}` : preId}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Effects */}
            {Object.entries(selectedTech.effects).length > 0 && (
              <div className="mb-3">
                <div className="text-xs font-bold text-slate-500 uppercase mb-1">Effects</div>
                <div className="space-y-1">
                  {Object.entries(selectedTech.effects).map(([key, val]) => (
                    <div key={key} className="flex justify-between text-xs">
                      <span className="text-slate-400">{key}</span>
                      <span className="text-cyan-300">+{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Unlocks */}
            {selectedTech.unlocks && (
              <div className="mb-3">
                <div className="text-xs font-bold text-slate-500 uppercase mb-1">Unlocks</div>
                <div className="text-xs text-slate-300 space-y-1">
                  {selectedTech.unlocks.buildings && (
                    <div>🏗️ Buildings: {selectedTech.unlocks.buildings.join(', ')}</div>
                  )}
                  {selectedTech.unlocks.shipComponents && (
                    <div>🚀 Ship Components: {selectedTech.unlocks.shipComponents.join(', ')}</div>
                  )}
                  {selectedTech.unlocks.features && (
                    <div>✨ Features: {selectedTech.unlocks.features.join(', ')}</div>
                  )}
                </div>
              </div>
            )}

            {/* Cost */}
            <div className="mb-4">
              <div className="text-xs font-bold text-slate-500 uppercase mb-1">Cost</div>
              <div className="text-sm text-cyan-300">⚡ {selectedTech.cost} Research Points</div>
              {rpPerSecond > 0 && selectedTech.cost > 0 && (
                <div className="text-xs text-slate-500 mt-0.5">
                  ~{Math.ceil(selectedTech.cost / rpPerSecond)} seconds at current rate
                </div>
              )}
            </div>

            {/* Actions */}
            {(() => {
              const status = getStatus(selectedTech, researchedIds);
              if (status === 'researched') {
                return (
                  <div className="text-sm text-green-400 flex items-center gap-2">
                    <span>✅</span> Already researched
                  </div>
                );
              }
              if (status === 'researching') {
                return (
                  <button
                    onClick={() => onCancelResearch(selectedTech.id)}
                    className="w-full px-4 py-2 bg-red-900/60 hover:bg-red-800/60 text-red-200 rounded border border-red-700 text-sm transition"
                  >
                    ⏹ Cancel Research
                  </button>
                );
              }
              if (status === 'available') {
                const canAfford = rpAvailable >= selectedTech.cost;
                return (
                  <button
                    onClick={() => onStartResearch(selectedTech.id)}
                    disabled={!canAfford}
                    className={`w-full px-4 py-2 rounded border text-sm transition ${
                      canAfford
                        ? 'bg-blue-900/60 hover:bg-blue-800/60 text-blue-200 border-blue-600'
                        : 'bg-slate-800 text-slate-600 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    {canAfford ? '🔬 Start Research' : '⚡ Insufficient RP'}
                  </button>
                );
              }
              return (
                <div className="text-sm text-slate-500">
                  🔒 Complete prerequisites to unlock
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
