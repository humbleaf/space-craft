import type { CodexEntry } from './types';
import { findNativeCreatureDef } from './creatures';
import { HYBRID_CATALOG } from './hybrids';
import { blendHex, buildProceduralHybridIconSvg } from './hybrid-creature-icon';

function colorForTypeId(id: string, fallback: string): string {
  const d = findNativeCreatureDef(id) ?? HYBRID_CATALOG.find((h) => h.id === id);
  return d?.color ?? fallback;
}

/** Static or procedural SVG + accent color for codex / lab lists. */
export function getCodexEntryPortrait(entry: CodexEntry): { svg: string; color: string } {
  if (entry.type === 'hybrid' && entry.lineageParentTypeIds?.[0] && entry.lineageParentTypeIds[1]) {
    const [a, b] = entry.lineageParentTypeIds;
    const cA = colorForTypeId(a, '#94a3b8');
    const cB = colorForTypeId(b, '#64748b');
    return {
      svg: buildProceduralHybridIconSvg(cA, cB, entry.imageSeed, entry.id),
      color: blendHex(cA, cB, 0.5),
    };
  }

  if (entry.speciesTypeId) {
    const def =
      findNativeCreatureDef(entry.speciesTypeId) ??
      HYBRID_CATALOG.find((h) => h.id === entry.speciesTypeId);
    if (def) return { svg: def.svg, color: def.color };
  }

  return { svg: '', color: '#94a3b8' };
}

/** Procedural icon for caged hybrid (same paint rules as codex hybrids). */
export function getLineagePortrait(
  parentA: string,
  parentB: string,
  seed: number,
  uniqueKey: string
): { svg: string; color: string } {
  const cA = colorForTypeId(parentA, '#94a3b8');
  const cB = colorForTypeId(parentB, '#64748b');
  return {
    svg: buildProceduralHybridIconSvg(cA, cB, seed, uniqueKey),
    color: blendHex(cA, cB, 0.5),
  };
}
