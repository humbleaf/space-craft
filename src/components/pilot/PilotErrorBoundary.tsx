'use client';

import { Component, type ReactNode } from 'react';
import { useGameStore } from '@/lib/store';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class PilotErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return <PilotErrorFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}

function PilotErrorFallback({ error }: { error: Error }) {
  const exitPilotMode = useGameStore((s) => s.exitPilotMode);

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black p-6 text-center">
      <p className="text-red-400 font-bold mb-2">Pilot mode failed to load</p>
      <p className="text-gray-500 text-xs mb-4 max-w-md font-mono">{error.message}</p>
      <button
        type="button"
        onClick={() => exitPilotMode()}
        className="px-4 py-2 bg-blue-900/60 border border-blue-700 text-blue-200 rounded"
      >
        Return to Galaxy
      </button>
    </div>
  );
}
