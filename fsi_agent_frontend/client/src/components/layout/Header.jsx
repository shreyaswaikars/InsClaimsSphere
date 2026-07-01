import { Bell } from 'lucide-react';
import { LiveIndicator } from '../shared/LiveIndicator';
import { useLiveStore } from '../../store/liveStore';
import * as Popover from '@radix-ui/react-popover';
import { formatDateTime } from '../../lib/utils';

export function Header({ title }) {
  const { notifications, clearNotifications } = useLiveStore();

  return (
    <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-20">
      <h1 className="text-lg font-semibold text-slate-800">{title}</h1>
      <div className="flex items-center gap-4">
        <LiveIndicator />
        <Popover.Root>
          <Popover.Trigger asChild>
            <button className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
              <Bell size={18} />
              {notifications.length > 0 && (
                <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
              )}
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="end" sideOffset={8}
              className="w-80 bg-white rounded-xl border border-slate-200 shadow-lg p-3 z-50">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-slate-700">Live Notifications</p>
                {notifications.length > 0 && (
                  <button onClick={clearNotifications} className="text-xs text-blue-600 hover:underline">Clear</button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">No new notifications</p>
              ) : (
                <div className="space-y-1.5 max-h-64 overflow-y-auto">
                  {notifications.map(n => (
                    <div key={n.id} className={`text-xs p-2 rounded-lg ${n.type === 'claim' ? 'bg-blue-50' : 'bg-emerald-50'}`}>
                      <p className="text-slate-700">{n.message}</p>
                      <p className="text-slate-400 mt-0.5">{formatDateTime(n.ts)}</p>
                    </div>
                  ))}
                </div>
              )}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </header>
  );
}
