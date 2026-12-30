import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 inline-flex items-center gap-2 rounded-lg bg-[#181A1F] px-3.5 py-2 text-xs font-medium text-[#F4F2EC] shadow-lg dark:bg-[#2A2F3A] dark:text-white whitespace-nowrap"
    >
      <WifiOff className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
      <span>Offline mode — working locally</span>
    </div>
  );
}
