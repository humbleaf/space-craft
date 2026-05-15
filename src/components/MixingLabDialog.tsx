'use client';

import { useState } from 'react';
import { CreatureSample, CreatureGenome } from '@/lib/types';
import { mixGenomes, previewMix } from '@/lib/genetics';

interface Props {
  open: boolean;
  samples: CreatureSample[];
  onClose: () => void;
  onSynthesize: (genome: CreatureGenome) => void;
  credits: number;
}

export default function MixingLabDialog({ open, samples, onClose, onSynthesize, credits }: Props) {
  const [slotA, setSlotA] = useState<CreatureSample | null>(null);
  const [slotB, setSlotB] = useState<CreatureSample | null>(null);
  const [preview, setPreview] = useState<ReturnType<typeof previewMix> | null>(null);
  const [result, setResult] = useState<CreatureGenome | null>(null);

  if (!open) return null;

  const canMix = slotA && slotB && credits >= 50;

  function handlePreview() {
    if (!slotA || !slotB) return;
    setPreview(previewMix(slotA, slotB));
    setResult(null);
  }

  function handleSynthesize() {
    if (!slotA || !slotB || credits < 50) return;
    const genome = mixGenomes(slotA, slotB);
    if (genome) {
      setResult(genome);
      onSynthesize(genome);
    } else {
      setResult(null); // lethal failure
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60">
      <div className="bg-gray-900 border border-gray-700 rounded-lg shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">🧪 Mixing Lab</h2>
            <div className="text-xs text-gray-400">Combine creature genomes to synthesize new lifeforms</div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-xl">×</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Sample slots */}
          <div className="grid grid-cols-2 gap-4">
            <SampleSlot label="Parent A" sample={slotA} samples={samples} onSelect={setSlotA} onClear={() => { setSlotA(null); setPreview(null); }} />
            <SampleSlot label="Parent B" sample={slotB} samples={samples} onSelect={setSlotB} onClear={() => { setSlotB(null); setPreview(null); }} />
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <button
              onClick={handlePreview}
              disabled={!slotA || !slotB}
              className="px-3 py-1.5 bg-blue-800 hover:bg-blue-700 disabled:bg-gray-800 disabled:text-gray-500 rounded text-sm text-white"
            >
              🔮 Preview Mix
            </button>
            <button
              onClick={handleSynthesize}
              disabled={!canMix}
              className="px-3 py-1.5 bg-green-800 hover:bg-green-700 disabled:bg-gray-800 disabled:text-gray-500 rounded text-sm text-white font-bold"
            >
              🧬 Synthesize (50 BC)
            </button>
          </div>

          {/* Preview panel */}
          {preview && (
            <div className="bg-black/30 rounded-lg p-3 border border-gray-800 space-y-2">
              <div className="text-xs font-bold text-blue-300">Mix Preview</div>
              {preview.outcomes.map((o, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <div className="w-16 text-gray-400">{o.probability}%</div>
                  <div className="flex-1">
                    {o.traits.map((t) => (
                      <span key={t.name} className={`inline-block px-1.5 py-0.5 rounded mr-1 text-[10px] ${
                        t.dominant ? 'bg-green-900/40 text-green-300' : 'bg-yellow-900/40 text-yellow-300'
                      }`}>
                        {t.name} {t.value}
                      </span>
                    ))}
                  </div>
                  <div className="text-gray-500 w-20 text-right">Viability {o.viability}%</div>
                </div>
              ))}
              {preview.lethalProbability > 0 && (
                <div className="text-xs text-red-400 mt-1">⚠️ {preview.lethalProbability}% chance of lethal failure</div>
              )}
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="bg-green-900/20 rounded-lg p-3 border border-green-700">
              <div className="text-sm font-bold text-green-300">✅ Synthesis Successful!</div>
              <div className="text-xs text-gray-300 mt-1">Genome ID: {result.id}</div>
              <div className="text-xs text-gray-400">Viability: {result.viability}% • Hash: {result.hash}</div>
              <div className="flex flex-wrap gap-1 mt-2">
                {result.traits.map((t) => (
                  <span key={t.name} className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-300">
                    {t.name}: {t.value}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Lethal result */}
          {slotA && slotB && result === null && (
            <div className="text-xs text-red-400 italic">⚠️ Lethal combination — organisms are incompatible.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function SampleSlot({
  label,
  sample,
  samples,
  onSelect,
  onClear,
}: {
  label: string;
  sample: CreatureSample | null;
  samples: CreatureSample[];
  onSelect: (s: CreatureSample) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="bg-black/30 rounded-lg border border-gray-700 p-3">
      <div className="text-xs font-bold text-gray-400 mb-2">{label}</div>
      {sample ? (
        <div className="space-y-1">
          <div className="text-sm font-bold text-white">Sample #{sample.creatureTypeId}</div>
          <div className="text-[10px] text-gray-400">Quality: {'⭐'.repeat(sample.quality)} • DNA: {sample.dnaHash.slice(0, 8)}...</div>
          <div className="flex flex-wrap gap-1 mt-1">
            {sample.traits.map((t) => (
              <span key={t.name} className="text-[10px] px-1 py-0.5 rounded bg-gray-800 text-gray-300">
                {t.name} {t.value}
              </span>
            ))}
          </div>
          <button onClick={onClear} className="text-[10px] text-red-400 hover:text-red-300 mt-1">Remove</button>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="text-xs text-gray-500 italic">No sample selected</div>
          <button onClick={() => setOpen(!open)} className="text-xs text-blue-400 hover:text-blue-300">
            {open ? 'Close' : 'Select from inventory'} →
          </button>
          {open && (
            <div className="mt-2 space-y-1 max-h-48 overflow-y-auto">
              {samples.length === 0 && (
                <div className="text-[10px] text-gray-500">No samples available. Send biologists to collect them!</div>
              )}
              {samples.map((s) => (
                <button
                  key={s.creatureId + s.dnaHash}
                  onClick={() => { onSelect(s); setOpen(false); }}
                  className="w-full text-left px-2 py-1 rounded bg-gray-800 hover:bg-gray-700 text-xs text-gray-300 transition"
                >
                  <div className="flex justify-between">
                    <span>#{s.creatureTypeId}</span>
                    <span className="text-yellow-400">{'⭐'.repeat(s.quality)}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
