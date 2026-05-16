'use client';

import { Creature } from '@/lib/types';
import { CREATURE_CATALOG } from '@/lib/creatures';
import { HYBRID_CATALOG } from '@/lib/hybrids';
import { useMemo } from 'react';
import { getCreaturePortrait } from '@/lib/hybrid-creature-icon';

interface Props {
  creature: Creature | null;
  onClose: () => void;
  onStudy?: (creatureId: string) => void;
  canStudy?: boolean;
}

export default function CreatureDialog({ creature, onClose, onStudy, canStudy }: Props) {
  const typeDef = useMemo(() => {
    if (!creature) return null;
    return CREATURE_CATALOG.find(t => t.id === creature.typeId) || HYBRID_CATALOG.find(t => t.id === creature.typeId) || null;
  }, [creature]);

  const { svg: portraitSvg, glowColor } = useMemo(
    () => (creature ? getCreaturePortrait(creature, typeDef) : { svg: '', glowColor: '#fff' }),
    [creature, typeDef]
  );

  if (!creature || !typeDef) return null;

  const originLabel =
    creature.labOrigin === 'release'
      ? 'Lab release • Roams continent'
      : creature.labOrigin === 'deploy'
        ? 'Deployed • Roams continent'
        : 'Territory creature';

  const s = creature.stats;
  const isStudied = creature.studied;
  const canSendStudy = canStudy !== false && !isStudied && onStudy;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="bg-gray-900 border border-gray-600 rounded-lg shadow-2xl w-80 max-w-[90vw] p-4 text-white"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-12 h-12 shrink-0"
            dangerouslySetInnerHTML={{ __html: portraitSvg }}
            style={{ imageRendering: 'pixelated' }}
          />
          <div>
            <h2 className="text-base font-bold" style={{ color: glowColor }}>{creature.name}</h2>
            <div className="text-[10px] text-gray-400">{originLabel} • ID: {creature.id.slice(-6)}</div>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-gray-300 leading-relaxed mb-3 border-b border-gray-700 pb-3">
          {creature.description}
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <StatBox label="Health" value={`${s.health}/${s.maxHealth}`} color="#ef4444" />
          <StatBox label="Strength" value={s.strength.toString()} color="#f87171" />
          <StatBox label="Defense" value={s.defense.toString()} color="#60a5fa" />
          <StatBox label="Speed" value={`${s.speed} t/s`} color="#4ade80" />
          <StatBox label="Aggression" value={`${s.aggression}%`} color="#f59e0b" />
          <StatBox label="Size" value={`${creature.size || 1}×${creature.size || 1}`} color="#e879f9" />
        </div>

        {/* Close button */}
        {canSendStudy && (
          <button
            onClick={() => {
              onStudy!(creature.id);
              onClose();
            }}
            className="w-full py-1.5 bg-purple-700 hover:bg-purple-600 rounded text-xs font-medium transition mb-2"
          >
            Send Biologist to Study
          </button>
        )}
        <button
          onClick={onClose}
          className="w-full py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-xs font-medium transition"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-black/30 rounded p-2">
      <div className="text-[10px] text-gray-400 uppercase tracking-wider">{label}</div>
      <div className="text-sm font-bold" style={{ color }}>{value}</div>
    </div>
  );
}
