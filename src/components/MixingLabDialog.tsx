'use client';

import { useMemo, useState, useEffect } from 'react';
import type { Planet } from '@/lib/types';
import { useGameStore } from '@/lib/store';
import {
  computeMixingCost,
  countSamplesForType,
  lookupSpeciesDef,
  resolveOutcomePool,
} from '@/lib/mixology-engine';
import { getHybridSpeciesById } from '@/lib/hybrids';
import { getLineagePortrait } from '@/lib/codex-portrait';

interface Props {
  open: boolean;
  planet: Planet;
  credits: number;
  onClose: () => void;
  /** Pre-fill parent species (e.g. from codex “Synthesize again”). */
  initialParents?: [string, string] | null;
}

function tierBarColor(tier: number): string {
  switch (tier) {
    case 1:
      return 'bg-slate-400';
    case 2:
      return 'bg-green-500';
    case 3:
      return 'bg-blue-500';
    case 4:
      return 'bg-purple-500';
    default:
      return 'bg-amber-400';
  }
}

export default function MixingLabDialog({ open, planet, credits, onClose, initialParents = null }: Props) {
  const startMixing = useGameStore((s) => s.startMixing);
  const cancelMixing = useGameStore((s) => s.cancelMixing);
  const releaseHybridToWild = useGameStore((s) => s.releaseHybridToWild);
  const deployHybrid = useGameStore((s) => s.deployHybrid);
  const vaultHybrid = useGameStore((s) => s.vaultHybrid);
  const addToast = useGameStore((s) => s.addToast);

  const [parentA, setParentA] = useState<string | null>(null);
  const [parentB, setParentB] = useState<string | null>(null);
  const [physicistId, setPhysicistId] = useState<string | null>(null);

  const lab = planet.researchLab;
  const entries = lab?.codexEntries ?? [];

  const eligibleParents = useMemo(() => {
    const bySpecies = new Map<string, (typeof entries)[0]>();
    for (const e of entries) {
      if (!e.speciesTypeId) continue;
      if (e.type === 'creature' && e.fieldResearchComplete === false) continue;
      if (countSamplesForType(planet, e.speciesTypeId) < 1) continue;
      const cur = bySpecies.get(e.speciesTypeId);
      if (!cur) {
        bySpecies.set(e.speciesTypeId, e);
        continue;
      }
      const curDone = cur.fieldResearchComplete !== false;
      const nextDone = e.fieldResearchComplete !== false;
      if (nextDone && !curDone) bySpecies.set(e.speciesTypeId, e);
    }
    return Array.from(bySpecies.values()).sort((a, b) => (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' }));
  }, [entries, planet]);

  const defA = parentA ? lookupSpeciesDef(parentA) : undefined;
  const defB = parentB ? lookupSpeciesDef(parentB) : undefined;

  const poolPreview = useMemo(() => {
    if (!defA || !defB || !lab) return null;
    return resolveOutcomePool(defA, defB, {
      labLevel: lab.level,
      physicistLevel: planet.physicists?.find((p) => p.id === physicistId)?.level ?? 1,
    });
  }, [defA, defB, lab, physicistId, planet.physicists]);

  const costInfo =
    defA && defB && lab ? computeMixingCost(defA, defB, lab.level) : { credits: 0, durationSeconds: 0 };

  useEffect(() => {
    if (!open) {
      setParentA(null);
      setParentB(null);
      setPhysicistId(null);
    }
  }, [open]);

  useEffect(() => {
    if (open && initialParents) {
      setParentA(initialParents[0]);
      setParentB(initialParents[1]);
    }
  }, [open, initialParents]);

  if (!open || !lab) return null;

  const idlePhysicists = planet.physicists?.filter((p) => p.status === 'idle') ?? [];
  const mixingJobs = planet.mixingJobs ?? [];
  const caged = planet.hybrids?.filter((h) => h.status === 'caged') ?? [];

  const handleSplice = () => {
    if (!parentA || !parentB || !physicistId) {
      addToast('Select two parents and a physicist.', 'warning');
      return;
    }
    const res = startMixing(planet.id, parentA, parentB, physicistId);
    if (!res.ok) {
      addToast(res.reason || 'Splice failed', res.lethal ? 'warning' : 'error');
      return;
    }
    addToast('Splice started — incubation in progress.', 'success');
    setParentA(null);
    setParentB(null);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70">
      <div className="bg-gray-900 border border-purple-800/60 rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col mx-2">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">Mixology — Gene Splicer</h2>
            <div className="text-xs text-gray-400">
              One species per dropdown row (totals samples). Releases step out from the Research Lab into the wild;
              Deploy assigns colony bonuses — both appear on the map.
            </div>
          </div>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-white text-xl">
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400">Parent A</label>
              <select
                className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1.5 text-sm text-white"
                value={parentA ?? ''}
                onChange={(e) => setParentA(e.target.value || null)}
              >
                <option value="">— Select —</option>
                {eligibleParents.map((e) => (
                  <option key={`a-${e.speciesTypeId}`} value={e.speciesTypeId!}>
                    {e.name} ({countSamplesForType(planet, e.speciesTypeId!)} samples)
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400">Parent B</label>
              <select
                className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1.5 text-sm text-white"
                value={parentB ?? ''}
                onChange={(e) => setParentB(e.target.value || null)}
              >
                <option value="">— Select —</option>
                {eligibleParents.map((e) => (
                  <option key={`b-${e.speciesTypeId}`} value={e.speciesTypeId!}>
                    {e.name} ({countSamplesForType(planet, e.speciesTypeId!)} samples)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 items-center">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-500 w-14">Preview A</span>
              <div className="w-12 h-12 rounded border border-gray-600 bg-gray-800/90 overflow-hidden flex items-center justify-center">
                {defA?.svg ? (
                  <div
                    className="w-10 h-10 [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: defA.svg }}
                    style={{ imageRendering: 'pixelated' }}
                  />
                ) : (
                  <span className="text-gray-600 text-xs">—</span>
                )}
              </div>
              {defA?.name && (
                <span className="text-[10px] text-gray-400 max-w-[120px] truncate" style={{ color: defA.color }}>
                  {defA.name}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-500 w-14">Preview B</span>
              <div className="w-12 h-12 rounded border border-gray-600 bg-gray-800/90 overflow-hidden flex items-center justify-center">
                {defB?.svg ? (
                  <div
                    className="w-10 h-10 [&>svg]:w-full [&>svg]:h-full"
                    dangerouslySetInnerHTML={{ __html: defB.svg }}
                    style={{ imageRendering: 'pixelated' }}
                  />
                ) : (
                  <span className="text-gray-600 text-xs">—</span>
                )}
              </div>
              {defB?.name && (
                <span className="text-[10px] text-gray-400 max-w-[120px] truncate" style={{ color: defB.color }}>
                  {defB.name}
                </span>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400">Physicist (idle)</label>
            <select
              className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1.5 text-sm text-white"
              value={physicistId ?? ''}
              onChange={(e) => setPhysicistId(e.target.value || null)}
            >
              <option value="">— Select —</option>
              {idlePhysicists.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · Lv.{p.level}
                </option>
              ))}
            </select>
            {idlePhysicists.length === 0 && (
              <div className="text-[10px] text-amber-400">Hire a physicist or wait for an active splice to finish.</div>
            )}
          </div>

          {poolPreview && poolPreview.outcomes.length > 0 && (
            <div className="bg-black/40 rounded-lg border border-gray-800 p-3 space-y-2">
              <div className="text-xs font-bold text-purple-300">Weighted outcomes (top pool)</div>
              <div className="text-[10px] text-red-400">Lethal splice risk: ~{poolPreview.lethalPercent}%</div>
              <div className="flex h-8 w-full rounded overflow-hidden border border-gray-700">
                {poolPreview.outcomes.map((o) => (
                  <div
                    key={o.typeId}
                    className={`${tierBarColor(o.tier)} min-w-[2px] flex items-center justify-center text-[9px] text-black font-bold overflow-hidden px-0.5`}
                    style={{ flex: `${Math.max(0.1, o.percent)} 1 0%` }}
                    title={`${o.name} (T${o.tier}): ${o.percent}%`}
                  >
                    {o.percent >= 8 ? `${o.percent.toFixed(0)}%` : ''}
                  </div>
                ))}
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {poolPreview.outcomes.map((o) => (
                  <div key={o.typeId} className="flex justify-between text-[10px] text-gray-300">
                    <span>
                      {o.name} <span className="text-gray-500">T{o.tier}</span>
                    </span>
                    <span className="font-mono">{o.percent}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              disabled={
                !parentA ||
                !parentB ||
                !physicistId ||
                parentA === parentB ||
                credits < costInfo.credits ||
                mixingJobs.length > 0
              }
              onClick={handleSplice}
              className="px-4 py-2 bg-green-800 hover:bg-green-700 disabled:bg-gray-800 disabled:text-gray-500 rounded text-sm font-bold text-white"
            >
              Start splice ({costInfo.credits} BC · ~{costInfo.durationSeconds}s)
            </button>
            <span className="text-xs text-gray-500">Credits: {credits.toFixed(0)} BC</span>
            {mixingJobs.length > 0 && (
              <span className="text-xs text-amber-400">Finish current incubation before another splice.</span>
            )}
          </div>

          {mixingJobs.length > 0 && (
            <div className="border border-gray-700 rounded-lg p-3 space-y-2">
              <div className="text-xs font-bold text-cyan-300">Incubation tray</div>
              {mixingJobs.map((j) => (
                <div key={j.id} className="flex items-center gap-2">
                  <div className="flex-1">
                    <div className="text-[10px] text-gray-400">
                      {j.parentTypeA} × {j.parentTypeB} → rolling…
                    </div>
                    <div className="w-full h-2 bg-gray-800 rounded-full mt-1">
                      <div
                        className="h-full bg-cyan-500 rounded-full transition-all"
                        style={{ width: `${j.progress}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      cancelMixing(planet.id, j.id);
                      addToast('Splice cancelled — samples & BC refunded.', 'info');
                    }}
                    className="text-[10px] text-red-400 hover:text-red-300 underline shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          )}

          {caged.length > 0 && (
            <div className="border border-green-900/50 rounded-lg p-3 space-y-2">
              <div className="text-xs font-bold text-green-300">Specimens ready (choose one outcome)</div>
              <p className="text-[10px] text-gray-500 mb-2">
                <strong className="text-emerald-400">Release</strong>: appears next to your Research Lab and roams the
                continent. <strong className="text-blue-400">Deploy</strong>: stationed at the colony — passive bonus
                (if any), still visible on the map.
              </p>
              {caged.map((h) => {
                const d = getHybridSpeciesById(h.hybridTypeId) ?? lookupSpeciesDef(h.hybridTypeId);
                const { svg: cageSvg, color: cageGlow } = getLineagePortrait(
                  h.parentTypeIds[0],
                  h.parentTypeIds[1],
                  Math.abs(h.createdAt % 2147483647),
                  h.id
                );
                return (
                  <div
                    key={h.id}
                    className="bg-black/30 rounded p-2 flex flex-col gap-2 md:flex-row md:items-center md:justify-between"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-14 h-14 shrink-0 rounded border border-gray-600 bg-gray-800 overflow-hidden flex items-center justify-center"
                        style={cageGlow ? { boxShadow: `0 0 12px ${cageGlow}44` } : undefined}
                      >
                        <div
                          className="w-11 h-11 [&>svg]:w-full [&>svg]:h-full"
                          dangerouslySetInnerHTML={{ __html: cageSvg }}
                          style={{ imageRendering: 'pixelated' }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white">{d?.name ?? h.hybridTypeId}</div>
                        <div className="text-[10px] text-gray-500">
                          Parents: {h.parentTypeIds[0]} × {h.parentTypeIds[1]}
                        </div>
                      {d?.deployEffect && (
                        <div className="text-[10px] text-blue-300 mt-1">
                          Deploy bonus: {d.deployEffect.description}
                        </div>
                      )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          releaseHybridToWild(planet.id, h.id);
                          addToast(`${d?.name ?? 'Hybrid'} released from the lab into the wild.`, 'success');
                        }}
                        className="px-2 py-1.5 bg-emerald-800 hover:bg-emerald-700 rounded text-[10px] text-white font-semibold leading-tight"
                        title="Spawns beside the Research Lab and roams the continent"
                      >
                        Release — wild near lab
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deployHybrid(planet.id, h.id, 'station');
                          addToast(`${d?.name ?? 'Hybrid'} deployed at colony (+ bonuses).`, 'success');
                        }}
                        className="px-2 py-1.5 bg-blue-800 hover:bg-blue-700 rounded text-[10px] text-white font-semibold leading-tight"
                        title="Stationed unit: applies deploy effect, still appears on surface"
                      >
                        Deploy — colony station
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          vaultHybrid(planet.id, h.id);
                          addToast('Specimen vaulted — codex entry only.', 'info');
                        }}
                        className="px-2 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-[10px] text-white"
                      >
                        Vault
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
