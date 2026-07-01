import { NavLink } from 'react-router-dom';
import { LayoutDashboard, FileText, Users, AlertTriangle, ShieldCheck, ListChecks } from 'lucide-react';
import { cn } from '../../lib/utils';

const links = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/claims', icon: FileText, label: 'Claims' },
  { to: '/customers', icon: Users, label: 'Customers' },
  { to: '/fraud', icon: AlertTriangle, label: 'Fraud' },
  { to: '/compliance', icon: ShieldCheck, label: 'Compliance' },
  { to: '/decisions', icon: ListChecks, label: 'Decisions' },
];

export function Sidebar() {
  return (
    <aside className="fixed top-0 left-0 h-full w-60 bg-slate-900 text-white flex flex-col z-30">
      <div className="px-5 py-5 border-b border-slate-700">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-500 flex items-center justify-center text-white font-bold text-sm">I</div>
          <div>
            <p className="text-sm font-semibold text-white leading-tight">InsClaimsSphere</p>
            <p className="text-xs text-slate-400">AI Claims Platform</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn('flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors',
                isActive ? 'bg-blue-600 text-white font-medium' : 'text-slate-400 hover:bg-slate-800 hover:text-white')
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-5 py-4 border-t border-slate-700">
        <p className="text-xs text-slate-500">FSI Multi-Agent System</p>
        <p className="text-xs text-slate-600">Claude 3.5 · MongoDB Atlas</p>
      </div>
    </aside>
  );
}
