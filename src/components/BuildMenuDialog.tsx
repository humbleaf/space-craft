'use client';

import { BuildingType } from '@/lib/types';
import { useMemo } from 'react';

interface Props {
  open: boolean;
  buildingTypes: BuildingType[];
  ownedBuildings: string[]; // building type IDs already built
  credits: number;
  researchedTechIds: string[]; // tech IDs the player has researched
  onSelect: (buildingTypeId: string) => void;
  onClose: () => void;
}

export default function BuildMenuDialog({ open, buildingTypes, ownedBuildings, credits, researchedTechIds, onSelect, onClose }: Props) {
  const items = useMemo(() => {
    return buildingTypes
      .filter((bt) => bt.id !== 'colony-base') // can't build colony base manually
      .map((bt) => {
        const owned = ownedBuildings.includes(bt.id);
        const affordable = credits >= bt.cost;
        const techUnlocked = !bt.prerequisite || researchedTechIds.includes(bt.prerequisite);
        const disabled = !affordable || owned || !techUnlocked;
        return { bt, owned, affordable, techUnlocked, disabled };
      });
  }, [buildingTypes, ownedBuildings, credits, researchedTechIds]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700 shrink-0">
          <h2 className="text-lg font-bold text-white">Build Menu</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">×</button>
        </div>

        {/* Grid */}
        <div className="p-4 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-3">
          {items.map(({ bt, owned, affordable, techUnlocked, disabled }) => (
            <button
              key={bt.id}
              disabled={disabled}
              onClick={() => { onSelect(bt.id); onClose(); }}
              className={`
                relative rounded-lg border p-3 text-left transition
                ${disabled
                  ? 'border-gray-700 bg-gray-800/50 opacity-50 cursor-not-allowed'
                  : 'border-gray-600 bg-gray-800 hover:border-yellow-500 hover:bg-gray-700 cursor-pointer'}
              `}
            >
              {/* Color indicator */}
              <div className="flex items-center gap-2 mb-2">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: bt.color }} />
                <span className="font-semibold text-sm text-white">{bt.name}</span>
              </div>

              {/* Size badge */}
              <div className="text-xs text-gray-400 mb-1">
                {bt.size === 1 ? '1×1' : bt.size === 4 ? '2×2' : bt.size === 6 ? '3×2' : bt.size === 8 ? '4×2' : '3×3'}
                {' · '}
                {bt.buildTimeSeconds}s build
              </div>

              {/* Cost & Maintenance */}
              <div className="text-xs text-gray-300">
                {bt.cost} BC
                {bt.maintenance > 0 && ` · ${bt.maintenance} maint/turn`}
              </div>

              {/* Effects */}
              <div className="mt-2 text-xs text-gray-400">
                {Object.entries(bt.effects).map(([k, v]) => (
                  <span key={k} className="mr-2">+{v} {k}</span>
                ))}
              </div>

              {/* Status overlay */}
              {owned && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
                  <span className="text-xs font-bold text-yellow-400 uppercase tracking-wider">Already Built</span>
                </div>
              )}
              {!affordable && !owned && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-lg">
                  <span className="text-xs font-bold text-red-400 uppercase tracking-wider">No Funds</span>
                </div>
              )}
              {!techUnlocked && !owned && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg">
                  <span className="text-xs font-bold text-orange-400 uppercase tracking-wider">Locked</span>
                  <div className="absolute bottom-1.5 left-0 right-0 text-center text-[10px] text-orange-300/80">{bt.prerequisite ? `Requires: ${bt.prerequisite}` : ''}</div>
                </div>
              )}
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-gray-700 text-xs text-gray-400 shrink-0">
          Available credits: <span className="text-yellow-400 font-mono">{credits}</span> BC
          <span className="ml-3 text-gray-500">| Techs researched: {researchedTechIds.length}</span>
        </div>
      </div>
    </div>
  );
}
