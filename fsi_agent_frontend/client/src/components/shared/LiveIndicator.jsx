import { useLiveStore } from '../../store/liveStore';

export function LiveIndicator() {
  const connected = useLiveStore(s => s.connected);
  return (
    <div className="flex items-center gap-1.5">
      <span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-gray-400'}`} />
      <span className="text-xs text-slate-500">{connected ? 'Live' : 'Offline'}</span>
    </div>
  );
}
