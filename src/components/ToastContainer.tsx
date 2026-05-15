'use client';

import { useGameStore } from '@/lib/store';
import { Toast } from '@/lib/types';
import { useEffect } from 'react';

const typeColors: Record<Toast['type'], string> = {
  info:    'border-blue-500/40 bg-blue-900/40 text-blue-200',
  success: 'border-green-500/40 bg-green-900/40 text-green-200',
  warning: 'border-yellow-500/40 bg-yellow-900/40 text-yellow-200',
  error:   'border-red-500/40 bg-red-900/40 text-red-200',
};

const typeIcons: Record<Toast['type'], string> = {
  info:    'ℹ️',
  success: '✅',
  warning: '⚠️',
  error:   '❌',
};

export default function ToastContainer() {
  const toasts = useGameStore((s) => s.toasts) ?? [];
  const removeToast = useGameStore((s) => s.removeToast);

  useEffect(() => {
    const timers = toasts.map((t) =>
      setTimeout(() => removeToast(t.id), t.duration)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, removeToast]);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          onClick={() => removeToast(t.id)}
          className={`
            pointer-events-auto
            px-4 py-2.5 rounded-lg border text-sm shadow-lg backdrop-blur-sm
            transition-all duration-300 cursor-pointer
            ${typeColors[t.type]}
          `}
        >
          <div className="flex items-center gap-2">
            <span className="text-base">{typeIcons[t.type]}</span>
            <span className="font-medium">{t.message}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
