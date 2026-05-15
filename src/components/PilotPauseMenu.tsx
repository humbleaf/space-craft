'use client';

import { usePilotRefs } from './pilot/pilot-context';
import { useGameStore } from '@/lib/store';
import { getPilotExitSnapshot } from '@/lib/pilot-exit';

interface PilotPauseMenuProps {
  open: boolean;
  onClose: () => void;
}

export default function PilotPauseMenu({ open, onClose }: PilotPauseMenuProps) {
  const { refs } = usePilotRefs();
  const exitPilotMode = useGameStore((s) => s.exitPilotMode);

  if (!open) return null;

  const handleResume = () => {
    refs.current.paused = false;
    onClose();
  };

  const handleExit = () => {
    refs.current.paused = false;
    exitPilotMode(getPilotExitSnapshot(refs));
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 pointer-events-auto"
      data-testid="pilot-pause-menu"
    >
      <div className="bg-gray-950 border border-cyan-900/60 rounded-lg p-6 w-72 shadow-xl shadow-cyan-900/20">
        <h2 className="text-lg font-bold text-cyan-300 mb-4 text-center">Pilot Mode</h2>
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleResume}
            className="w-full py-2.5 bg-cyan-900/50 hover:bg-cyan-800/60 border border-cyan-700 text-cyan-100 rounded transition"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={handleExit}
            className="w-full py-2.5 bg-blue-900/40 hover:bg-blue-800/50 border border-blue-700 text-blue-100 rounded transition"
          >
            Exit to Galaxy
          </button>
        </div>
        <p className="text-[10px] text-gray-600 text-center mt-4">Position saves when you exit</p>
      </div>
    </div>
  );
}
