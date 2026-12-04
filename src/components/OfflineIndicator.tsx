import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] px-4 py-2 rounded-full bg-amber-500 text-black text-xs font-black tracking-wide shadow-2xl flex items-center gap-2 border border-amber-300"
    >
      <WifiOff className="w-4 h-4 stroke-[2.5] shrink-0" />
      <span>Você está offline — exibindo conteúdo salvo</span>
    </div>
  );
};
