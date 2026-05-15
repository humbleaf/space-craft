'use client';

import { useGameStore } from '@/lib/store';

export interface ShipMenuAnchor {
  x: number;
  y: number;
}

interface ShipContextMenuProps {
  anchor: ShipMenuAnchor | null;
  shipId: string | null;
  onClose: () => void;
  onInspect?: () => void;
}

export default function ShipContextMenu({
  anchor,
  shipId,
  onClose,
  onInspect,
}: ShipContextMenuProps) {
  const {
    ships,
    playerId,
    enterPilotMode,
    setShipDestination,
    deselectAllShips,
    selectShip,
  } = useGameStore();

  if (!anchor || !shipId) return null;

  const ship = ships.find((s) => s.id === shipId);
  if (!ship || ship.owner !== playerId) return null;

  const handlePilot = () => {
    if (enterPilotMode(shipId)) onClose();
  };

  const handleCancel = () => {
    setShipDestination(shipId, null);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-[25] pointer-events-auto" onClick={onClose} aria-hidden />
      <div
        className="fixed z-30 min-w-[160px] py-1 bg-gray-950/95 border border-cyan-900/50 rounded-lg shadow-xl shadow-black/50 pointer-events-auto animate-in fade-in zoom-in-95 duration-150"
        style={{ left: anchor.x + 12, top: anchor.y - 8 }}
        data-testid="ship-context-menu"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 py-1.5 border-b border-gray-800">
          <div className="text-xs font-bold text-white truncate">{ship.name}</div>
          <div className="text-[10px] text-gray-500 capitalize">{ship.status}</div>
        </div>
        <button
          type="button"
          data-testid="pilot-ship-btn"
          onClick={handlePilot}
          disabled={ship.status === 'moving'}
          className="w-full text-left px-3 py-2 text-sm text-cyan-300 hover:bg-cyan-950/50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          ▶ Pilot Ship
        </button>
        {ship.status === 'moving' && (
          <button
            type="button"
            onClick={handleCancel}
            className="w-full text-left px-3 py-2 text-sm text-amber-300 hover:bg-amber-950/30 transition"
          >
            Cancel Mission
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            selectShip(shipId);
            onInspect?.();
            onClose();
          }}
          className="w-full text-left px-3 py-2 text-sm text-gray-300 hover:bg-white/5 transition"
        >
          Inspect
        </button>
        <button
          type="button"
          onClick={() => {
            deselectAllShips();
            onClose();
          }}
          className="w-full text-left px-3 py-2 text-sm text-gray-500 hover:bg-white/5 transition border-t border-gray-800"
        >
          Close
        </button>
      </div>
    </>
  );
}
