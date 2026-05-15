'use client';

import { useGameStore } from '@/lib/store';
import { ShipDesign } from '@/lib/types';

export default function ShipDesignScreen() {
  const { shipDesigns, isShipDesignAvailable, getAvailableShipDesigns, technologies, setScreen } = useGameStore();

  const available = getAvailableShipDesigns();
  const locked = shipDesigns.filter((d: ShipDesign) => !isShipDesignAvailable(d.id));

  const classColors: Record<string, string> = {
    Frigate: '#06b6d4', Destroyer: '#3b82f6', Cruiser: '#8b5cf6',
    Battleship: '#f59e0b', Titan: '#ef4444', DoomStar: '#dc2626',
  };
  const roleColors: Record<string, string> = {
    Scout: '#10b981', Colony: '#22c55e', Combat: '#ef4444', Bomber: '#f97316', Transport: '#8b5cf6',
  };

  function getPrereqNames(design: ShipDesign): string[] {
    if (!design.requiredTechs) return [];
    return design.requiredTechs
      .map((id: string) => technologies.find((t) => t.id === id))
      .filter(Boolean)
      .map((t: any) => t.name);
  }

  return (
    <div className="w-full h-full bg-black flex flex-col" data-testid="ship-design-screen">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <h1 className="text-2xl text-orange-400 font-bold">Ship Design</h1>
        <button data-testid="back-btn" onClick={() => setScreen('galaxy')} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded">Back to Galaxy</button>
      </div>
      <div className="flex-1 p-6 overflow-y-auto space-y-8">
        {/* Available Designs */}
        {available.length > 0 && (
          <section>
            <h2 className="text-lg text-green-400 font-semibold mb-3">Available Designs</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {available.map((design) => (
                <DesignCard key={design.id} design={design} classColors={classColors} roleColors={roleColors} />
              ))}
            </div>
          </section>
        )}

        {/* Locked Designs */}
        {locked.length > 0 && (
          <section>
            <h2 className="text-lg text-gray-500 font-semibold mb-3">Locked Designs</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {locked.map((design) => {
                const prereqs = getPrereqNames(design);
                return (
                  <div key={design.id} data-testid={`design-card-${design.id}`} className="border border-gray-800 rounded-lg p-4 bg-gray-900/30 opacity-50">
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-bold text-lg text-gray-400">{design.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-gray-800 text-gray-400">Locked</span>
                    </div>
                    <div className="text-xs text-orange-400/80 mb-2">
                      Requires: {prereqs.join(', ') || '(unknown)'}
                    </div>
                    <DesignStats design={design} />
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function DesignCard({ design, classColors, roleColors }: { design: ShipDesign; classColors: Record<string, string>; roleColors: Record<string, string> }) {
  return (
    <div key={design.id} data-testid={`design-card-${design.id}`} className="border border-gray-800 rounded-lg p-4 bg-gray-900/30 hover:border-gray-700 transition-colors">
      <div className="flex items-center justify-between mb-3">
        <span className="font-bold text-lg">{design.name}</span>
        <div className="flex gap-1">
          <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: classColors[design.class] + '30', color: classColors[design.class] }}>{design.class}</span>
          <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: roleColors[design.role] + '30', color: roleColors[design.role] }}>{design.role}</span>
        </div>
      </div>
      <DesignStats design={design} />
    </div>
  );
}

function DesignStats({ design }: { design: ShipDesign }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2 text-sm mb-3">
        <div className="bg-black/40 p-2 rounded"><div className="text-gray-500 text-xs">Hull</div><div className="text-white font-mono">{design.hullPoints}</div></div>
        <div className="bg-black/40 p-2 rounded"><div className="text-gray-500 text-xs">Shields</div><div className="text-white font-mono">{design.shields}</div></div>
        <div className="bg-black/40 p-2 rounded"><div className="text-gray-500 text-xs">Speed</div><div className="text-white font-mono">{design.speed}</div></div>
        <div className="bg-black/40 p-2 rounded"><div className="text-gray-500 text-xs">Range</div><div className="text-white font-mono">{design.range}</div></div>
        <div className="bg-black/40 p-2 rounded"><div className="text-gray-500 text-xs">Beam Def</div><div className="text-white font-mono">{design.beamDefense}</div></div>
        <div className="bg-black/40 p-2 rounded"><div className="text-gray-500 text-xs">Missile Def</div><div className="text-white font-mono">{design.missileDefense}</div></div>
      </div>
      {design.weapons.length > 0 && (
        <div className="text-sm mb-2">
          <div className="text-gray-500 text-xs mb-1">Weapons</div>
          {design.weapons.map((w, i) => (
            <div key={i} className="text-gray-300">{w.count}x {w.type} ({w.damage} dmg, {w.range} range)</div>
          ))}
        </div>
      )}
      <div className="flex justify-between text-sm mt-3 pt-3 border-t border-gray-800">
        <span className="text-yellow-400">Cost: {design.cost} BC</span>
        <span className="text-gray-500">Maint: {design.maintenance} BC/turn</span>
      </div>
    </>
  );
}
