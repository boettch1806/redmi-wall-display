import { Wifi, WifiOff } from 'lucide-react';

const COPY = {
  connected: { label: 'Home Assistant Live', tone: 'text-emerald-300', icon: 'text-emerald-400' },
  connecting: { label: 'Verbinde…', tone: 'text-amber-200', icon: 'text-amber-300' },
  reconnecting: { label: 'Verbinde erneut…', tone: 'text-amber-200', icon: 'text-amber-300' },
  disconnected: { label: 'Getrennt', tone: 'text-rose-300', icon: 'text-rose-400' },
  preview: { label: 'Vorschau', tone: 'text-sky-200', icon: 'text-sky-300' },
};

export function StatusBadge({ status }) {
  const view = COPY[status] || COPY.disconnected;
  const online = status === 'connected' || status === 'connecting' || status === 'reconnecting' || status === 'preview';
  const Icon = online ? Wifi : WifiOff;
  return (
    <div
      className="flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-full bg-white/5 border border-white/10"
      role="status"
      aria-live="polite"
    >
      <Icon className={`w-4 h-4 ${view.icon} ${status === 'reconnecting' ? 'animate-pulse' : ''}`} />
      <span className={view.tone}>{view.label}</span>
    </div>
  );
}
