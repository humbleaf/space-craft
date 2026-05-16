'use client';

import { useState, useEffect } from 'react';
import { Planet, ResearchLabData, ResearchProject, Biologist, Physicist } from '@/lib/types';
import { useGameStore } from '@/lib/store';
import MixingLabDialog from './MixingLabDialog';
import { getCodexEntryPortrait } from '@/lib/codex-portrait';

interface Props {
  planet: Planet;
  onClose: () => void;
  onSetSpecialization: (spec: 'biology' | 'physics' | null) => void;
  onUpgrade: () => void;
  onHireBiologist: () => void;
  onHirePhysicist: () => void;
  onSendBiologist?: (biologistId: string) => void;
  onRecallBiologist?: (biologistId: string) => void;
}

export default function ResearchLabDialog({ planet, onClose, onSetSpecialization, onUpgrade, onHireBiologist, onHirePhysicist, onSendBiologist, onRecallBiologist }: Props) {
  const lab = planet.researchLab;
  const hasLabBuilding = !!lab;
  const [tab, setTab] = useState<'overview' | 'projects' | 'staff' | 'codex' | 'mixing'>('overview');
  const [codexFilter, setCodexFilter] = useState<'all' | 'creatures' | 'hybrids'>('all');
  const [mixOpen, setMixOpen] = useState(false);
  const [mixInitialParents, setMixInitialParents] = useState<[string, string] | null>(null);
  const credits = useGameStore((s) => s.empires.find((e) => e.id === s.playerId)?.credits ?? 0);
  const normalizeLabCodex = useGameStore((s) => s.normalizeLabCodex);

  // Do not depend on `lab`/`codexEntries`: new object refs every tick; normalize always clones lab → infinite loop.
  useEffect(() => {
    if (!hasLabBuilding) return;
    normalizeLabCodex(planet.id);
  }, [planet.id, hasLabBuilding, normalizeLabCodex]);

  if (!lab) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 max-w-md w-full">
          <h2 className="text-lg font-bold text-white mb-2">Research Lab</h2>
          <p className="text-sm text-gray-400 mb-4">No research lab on this planet. Build one first!</p>
          <button onClick={onClose} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded text-white text-sm">Close</button>
        </div>
      </div>
    );
  }

  const canUpgrade = lab.level < 5 && lab.upgradeProgress <= 0;
  const isUpgrading = lab.upgradeProgress > 0 && lab.upgradeProgress < 100;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">🔬 Research Lab — Level {lab.level}</h2>
            <div className="text-xs text-gray-400 mt-0.5">
              {lab.specialization ? (
                <span className={lab.specialization === 'biology' ? 'text-green-400' : 'text-blue-400'}>
                  {lab.specialization === 'biology' ? '🧬 Biology' : '⚛️ Physics'} Specialization
                </span>
              ) : (
                <span className="text-gray-500">No specialization selected</span>
              )}
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">×</button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-700 text-sm shrink-0">
          {(['overview', 'projects', 'staff', 'codex', 'mixing'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 capitalize transition ${
                tab === t ? 'text-yellow-400 border-b-2 border-yellow-400 bg-gray-800/50' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {t === 'mixing' ? '🧪 Mix' : t}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'overview' && (
            <div className="space-y-4">
              {/* Specialization cards */}
              {!lab.specialization && (
                <div className="space-y-3">
                  <div className="text-sm text-gray-300 font-semibold">Choose Specialization:</div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => onSetSpecialization('biology')}
                      className="rounded-lg border border-green-700 bg-green-900/20 p-4 text-left hover:bg-green-900/40 transition"
                    >
                      <div className="text-lg mb-1">🧬</div>
                      <div className="font-bold text-green-300">Biology</div>
                      <div className="text-xs text-gray-400 mt-1">Study creatures, collect samples, sequence genomes, and synthesize new life.</div>
                    </button>
                    <button
                      onClick={() => onSetSpecialization('physics')}
                      className="rounded-lg border border-blue-700 bg-blue-900/20 p-4 text-left hover:bg-blue-900/40 transition"
                    >
                      <div className="text-lg mb-1">⚛️</div>
                      <div className="font-bold text-blue-300">Physics</div>
                      <div className="text-xs text-gray-400 mt-1">Research quantum tech, warp drives, shields, and weapon systems.</div>
                    </button>
                  </div>
                </div>
              )}

              {/* Upgrade section */}
              <div className="bg-black/30 rounded-lg p-3 border border-gray-800">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-sm font-bold text-white">Lab Upgrade</div>
                    <div className="text-xs text-gray-400">Level {lab.level} → {Math.min(5, lab.level + 1)}</div>
                  </div>
                  {canUpgrade && (
                    <button
                      onClick={onUpgrade}
                      className="px-3 py-1.5 bg-yellow-700 hover:bg-yellow-600 rounded text-xs font-bold text-white"
                    >
                      Upgrade ({lab.upgradeCost} BC)
                    </button>
                  )}
                  {isUpgrading && (
                    <div className="text-xs text-yellow-400">Upgrading... {lab.upgradeProgress.toFixed(1)}%</div>
                  )}
                  {lab.level >= 5 && (
                    <span className="text-xs text-gray-500">Max Level</span>
                  )}
                </div>
                {isUpgrading && (
                  <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-yellow-500 rounded-full transition-all" style={{ width: `${lab.upgradeProgress}%` }} />
                  </div>
                )}
              </div>

              {/* Active projects summary */}
              <div className="bg-black/30 rounded-lg p-3 border border-gray-800">
                <div className="text-sm font-bold text-white mb-2">Active Projects ({lab.activeProjects.length})</div>
                {lab.activeProjects.filter((p) => !p.completed).length === 0 && (
                  <div className="text-xs text-gray-500 italic">No active projects. Go to the Projects tab to start one.</div>
                )}
                {lab.activeProjects.filter((p) => !p.completed).map((p) => (
                  <div key={p.id} className="mb-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-300">{p.name}</span>
                      <span className="text-gray-400">{p.progress.toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${p.progress}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'projects' && (
            <div className="space-y-3">
              {lab.activeProjects.map((p) => (
                <div key={p.id} className={`rounded-lg border p-3 ${p.completed ? 'border-green-700 bg-green-900/10' : 'border-gray-700 bg-gray-800/30'}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-sm font-bold text-white">{p.name}</div>
                      <div className="text-xs text-gray-400">{p.effect}</div>
                    </div>
                    <div className="text-xs font-mono">
                      {p.completed ? (
                        <span className="text-green-400">✓ Complete</span>
                      ) : (
                        <span className="text-yellow-400">{p.progress.toFixed(1)}%</span>
                      )}
                    </div>
                  </div>
                  {!p.completed && (
                    <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden mt-2">
                      <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${p.progress}%` }} />
                    </div>
                  )}
                  <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                    <span>Cost: {p.cost} BC</span>
                    <span>Time: {p.timeSeconds}s</span>
                  </div>
                </div>
              ))}
              {lab.completedProjects.length > 0 && (
                <div className="mt-4">
                  <div className="text-xs font-bold text-green-300 mb-2">Completed Projects ({lab.completedProjects.length})</div>
                  <div className="flex flex-wrap gap-2">
                    {lab.completedProjects.map((id) => {
                      const proj = lab.activeProjects.find((p) => p.id === id);
                      return (
                        <span key={id} className="text-[10px] px-2 py-1 rounded bg-green-900/30 border border-green-700 text-green-300">
                          {proj?.name || id}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'staff' && (
            <div className="space-y-4">
              {/* Biologists */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="text-sm font-bold text-green-300">🧬 Biologists ({(planet.biologists || []).length})</div>
                  <button
                    onClick={onHireBiologist}
                    className="px-3 py-1 bg-green-800 hover:bg-green-700 rounded text-xs text-white"
                  >
                    Hire (50 BC)
                  </button>
                </div>
                <div className="space-y-2">
                  {(planet.biologists || []).length === 0 && (
                    <div className="text-xs text-gray-500 italic">No biologists hired yet.</div>
                  )}
                  {(planet.biologists || []).map((b) => (
                    <div key={b.id} className="bg-black/30 rounded p-2 border border-gray-800 flex justify-between items-center">
                      <div>
                        <div className="text-xs font-bold text-white">{b.name}</div>
                        <div className="text-[10px] text-gray-400">Lv.{b.level} • {b.xp} XP • {b.status}</div>
                        <div className="text-[10px] text-gray-500">Samples: {b.samples.length} • Discovered: {b.discoveredCreatures.length}</div>
                      </div>
                      <div className="flex gap-1">
                        {b.status === 'idle' ? (
                          <button
                            onClick={() => onSendBiologist?.(b.id)}
                            className="px-2 py-1 bg-green-800 hover:bg-green-700 rounded text-[10px] text-white"
                          >
                            Send
                          </button>
                        ) : (
                          <button
                            onClick={() => onRecallBiologist?.(b.id)}
                            className="px-2 py-1 bg-yellow-800 hover:bg-yellow-700 rounded text-[10px] text-white"
                          >
                            Recall
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Physicists */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="text-sm font-bold text-blue-300">⚛️ Physicists ({(planet.physicists || []).length})</div>
                  <button
                    onClick={onHirePhysicist}
                    className="px-3 py-1 bg-blue-800 hover:bg-blue-700 rounded text-xs text-white"
                  >
                    Hire (50 BC)
                  </button>
                </div>
                <div className="space-y-2">
                  {(planet.physicists || []).length === 0 && (
                    <div className="text-xs text-gray-500 italic">No physicists hired yet.</div>
                  )}
                  {(planet.physicists || []).map((p) => (
                    <div key={p.id} className="bg-black/30 rounded p-2 border border-gray-800 flex justify-between items-center">
                      <div>
                        <div className="text-xs font-bold text-white">{p.name}</div>
                        <div className="text-[10px] text-gray-400">
                          Lv.{p.level} • {p.xp} XP •{' '}
                          {p.status === 'mixing'
                            ? '🔀 Gene splice'
                            : p.status === 'researching'
                              ? '⚛️ Research'
                              : 'Idle'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'codex' && (() => {
            const rawList = (lab.codexEntries?.length ? lab.codexEntries : planet.codex) ?? [];
            const displayed =
              codexFilter === 'all'
                ? rawList
                : codexFilter === 'creatures'
                  ? rawList.filter((e) => e.type !== 'hybrid')
                  : rawList.filter((e) => e.type === 'hybrid');

            return (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1">
                {(['all', 'creatures', 'hybrids'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setCodexFilter(f)}
                    className={`text-[11px] px-2 py-1 rounded border ${
                      codexFilter === f
                        ? 'border-purple-500 bg-purple-900/40 text-purple-100'
                        : 'border-gray-700 text-gray-400 hover:border-gray-500'
                    }`}
                  >
                    {f === 'all' ? 'All' : f === 'creatures' ? '🐾 Creatures' : '🧬 Hybrids'}
                  </button>
                ))}
              </div>
              {displayed.length === 0 && (
                <div className="text-xs text-gray-500 italic">
                  {rawList.length === 0
                    ? 'No discoveries yet. Send a biologist to study a creature on the map.'
                    : 'No entries in this tab.'}
                </div>
              )}
              {displayed.map((entry) => {
                const inProgress = entry.fieldResearchComplete === false;
                const pct = entry.fieldResearchProgress ?? (inProgress ? 0 : undefined);
                const isHybrid = entry.type === 'hybrid';
                const lineage = entry.lineageParentTypeIds;
                const { svg: thumbSvg, color: thumbGlow } = getCodexEntryPortrait(entry);
                return (
                <div key={entry.id} className={`bg-black/30 rounded-lg p-3 border ${inProgress ? 'border-amber-600/70' : 'border-gray-700'}`}>
                  <div className="flex items-start gap-3">
                    <div
                      className="w-11 h-11 shrink-0 rounded-md border border-gray-600 bg-gray-800/90 overflow-hidden flex items-center justify-center"
                      style={thumbGlow ? { boxShadow: `0 0 10px ${thumbGlow}55` } : undefined}
                    >
                      {thumbSvg ? (
                        <div
                          className="w-9 h-9 [&>svg]:w-full [&>svg]:h-full"
                          dangerouslySetInnerHTML={{ __html: thumbSvg }}
                          style={{ imageRendering: 'pixelated' }}
                        />
                      ) : (
                        <span className="text-lg">{isHybrid ? '🧬' : '🐾'}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="font-bold text-white">{entry.name}</span>
                    {inProgress ? (
                      <span className="text-[10px] text-amber-300 font-semibold">Observing…</span>
                    ) : (
                      <span className="text-[10px] text-gray-500">{isHybrid ? 'Synthesized' : 'Catalogued'}</span>
                    )}
                    <span className="text-[10px] text-gray-500">Planet {entry.firstDiscoveredOn.slice(-6)}</span>
                  </div>
                  {isHybrid && lineage && (
                    <div className="text-[10px] text-cyan-400/90 mb-1">
                      Lineage: {lineage[0]} × {lineage[1]}
                    </div>
                  )}
                  <div className="text-xs text-gray-400 mb-1">{entry.lore}</div>
                  {typeof pct === 'number' && (
                    <div className="mt-2">
                      <div className="flex justify-between text-[10px] text-gray-500 mb-0.5">
                        <span>{inProgress ? 'Field research' : 'Complete'}</span>
                        <span className="font-mono">{Math.round(pct)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${inProgress ? 'bg-amber-500' : 'bg-green-500'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(entry.traits || []).map((t) => (
                      <span key={t.name} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-300">
                        {t.name}: {t.value}
                      </span>
                    ))}
                  </div>
                  {isHybrid && lineage && lineage[0] && lineage[1] && (
                    <button
                      type="button"
                      onClick={() => {
                        setMixInitialParents(lineage);
                        setMixOpen(true);
                        setTab('mixing');
                      }}
                      className="mt-2 text-[11px] px-3 py-1 rounded bg-purple-800 hover:bg-purple-700 text-white font-semibold"
                    >
                      Synthesize again
                    </button>
                  )}
                </div>
                  </div>
                </div>
                );
              })}
            </div>
            );
          })()}

          {tab === 'mixing' && (
            <div className="text-center py-8 px-2">
              <div className="text-4xl mb-3">🧪</div>
              <div className="text-sm font-bold text-white mb-2">Genetic Mixing Lab</div>
              <div className="text-xs text-gray-400 max-w-md mx-auto mb-4">
                Pair catalogued species with samples and an idle physicist. Releases exit from the lab into local
                terrain; Deploy keeps colony bonuses while the specimen patrols nearby. Use Vault for codex-only
                storage.
              </div>
              <button
                type="button"
                onClick={() => {
                  setMixInitialParents(null);
                  setMixOpen(true);
                }}
                className="px-5 py-2.5 bg-purple-700 hover:bg-purple-600 rounded text-sm font-bold text-white"
              >
                Open Mixing Lab
              </button>
            </div>
          )}
        </div>
      </div>

      <MixingLabDialog
        open={mixOpen}
        planet={planet}
        credits={credits}
        initialParents={mixInitialParents}
        onClose={() => {
          setMixOpen(false);
          setMixInitialParents(null);
        }}
      />
    </div>
  );
}
