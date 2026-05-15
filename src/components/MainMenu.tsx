'use client';

import { useGameStore } from '@/lib/store';

export default function MainMenu() {
  const { startGame, loadGame } = useGameStore();

  return (
    <div className="w-screen h-screen bg-black flex flex-col items-center justify-center" data-testid="main-menu">
      <div className="text-center mb-12">
        <h1 className="text-6xl font-bold text-blue-400 mb-2" data-testid="game-title">M<sup>3</sup></h1>
        <p className="text-xl text-gray-400 tracking-widest">MASTERS OF ORION II</p>
      </div>

      <div className="w-80 space-y-3">
        <button
          data-testid="new-game-btn"
          onClick={() => startGame('Medium', 'Normal', 4)}
          className="w-full py-3 bg-blue-900/60 hover:bg-blue-800/80 border border-blue-700 text-blue-200 rounded text-lg transition"
        >
          New Game
        </button>
        <button
          data-testid="load-game-btn"
          onClick={() => {
            const json = typeof window !== 'undefined' ? localStorage.getItem('m3-save') : null;
            if (json) {
              const ok = loadGame(json);
              if (!ok) alert('Failed to load save game');
            } else {
              alert('No save game found');
            }
          }}
          className="w-full py-3 bg-gray-900/60 hover:bg-gray-800/80 border border-gray-700 text-gray-400 rounded text-lg transition"
        >
          Load Game
        </button>
        <button
          data-testid="settings-btn"
          className="w-full py-3 bg-gray-900/60 hover:bg-gray-800/80 border border-gray-700 text-gray-400 rounded text-lg transition"
        >
          Settings
        </button>
      </div>

      <div className="mt-12 text-xs text-gray-600">
        v1.0.0 | Built with Next.js + Three.js
      </div>
    </div>
  );
}
