import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 z-[85] flex items-center gap-2 rounded-lg border border-[#EAB308]/50 bg-[#1B1508]/95 px-3 py-2 text-xs font-medium text-[#FDE047] shadow-lg backdrop-blur-md lg:bottom-4"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#EAB308]" aria-hidden="true" />
      <span>Offline Mode — Local Hunter data active</span>
    </div>
  );
}
