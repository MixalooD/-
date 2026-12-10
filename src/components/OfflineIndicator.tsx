import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md bg-[#1C1917] text-[#FBF9F5] border border-[#D6CEBE]/30 px-3.5 py-2 text-xs font-medium shadow-md print:hidden"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D6CEBE] shrink-0" aria-hidden="true" />
      <span>Офлайн-режим — конспект доступен из локального кэша</span>
    </div>
  );
}
