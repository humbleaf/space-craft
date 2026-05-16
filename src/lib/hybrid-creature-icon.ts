import type { Creature } from './types';
import type { CreatureTypeDef } from './creatures';
import { findNativeCreatureDef } from './creatures';
import { HYBRID_CATALOG } from './hybrids';

function mulberry32(a: number) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let s = hex.replace('#', '').trim();
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (x: number) =>
    Math.max(0, Math.min(255, Math.round(x)))
      .toString(16)
      .padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function blendHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t);
}

function lookupSpeciesColor(id: string, fallback: string): string {
  const d = findNativeCreatureDef(id) ?? HYBRID_CATALOG.find((h) => h.id === id);
  return d?.color ?? fallback;
}

function hashToId(s: string, seed: number): string {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(16);
}

/** Pixel-ish procedural portrait: gradient between parent colors + seeded organic blobs. */
export function buildProceduralHybridIconSvg(
  cA: string,
  cB: string,
  seed: number,
  /** Keeps gradient IDs unique when many SVGs are in the DOM. */
  domUniqueKey = ''
): string {
  const rand = mulberry32(seed >>> 0);
  const mix = blendHex(cA, cB, 0.35 + rand() * 0.3);
  const deep = blendHex(cA, cB, 0.78);
  const gid = `hg_${hashToId(domUniqueKey || 'x', seed)}`;
  const accents: string[] = [];
  const blobs = 3 + Math.floor(rand() * 4);
  for (let i = 0; i < blobs; i++) {
    const cx = 4 + Math.floor(rand() * 16);
    const cy = 4 + Math.floor(rand() * 16);
    const rx = 1.5 + rand() * 3;
    const ry = 1.5 + rand() * 3;
    const fill = rand() > 0.5 ? cA : cB;
    accents.push(
      `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(
        1
      )}" fill="${fill}" opacity="0.32"/>`
    );
  }
  const core = blendHex(mix, '#ffffff', 0.22);
  return `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${cA}"/><stop offset="50%" stop-color="${mix}"/><stop offset="100%" stop-color="${cB}"/></linearGradient></defs><rect width="24" height="24" rx="4" fill="url(#${gid})"/><path d="M12 5 C18 8 18 16 12 19 C6 16 6 8 12 5" fill="${mix}" stroke="${deep}" stroke-width="0.65" opacity="0.95"/>${accents.join(
    ''
  )}<circle cx="12" cy="11" r="2.2" fill="${core}" opacity="0.92"/></svg>`;
}

export function getCreaturePortrait(
  creature: Creature,
  typeDef: CreatureTypeDef | null
): { svg: string; glowColor: string } {
  const lineage = creature.lineageParentTypeIds;
  if (creature.iconSeed != null && lineage?.[0] && lineage[1]) {
    const cA = lookupSpeciesColor(lineage[0], typeDef?.color ?? '#94a3b8');
    const cB = lookupSpeciesColor(lineage[1], typeDef?.color ?? '#64748b');
    const glow = blendHex(cA, cB, 0.5);
    return {
      svg: buildProceduralHybridIconSvg(cA, cB, creature.iconSeed, creature.id),
      glowColor: glow,
    };
  }
  return { svg: typeDef?.svg ?? '', glowColor: typeDef?.color ?? '#ffffff' };
}
