import { Heart, Home, Car, Plane, Smartphone, Users } from 'lucide-react';
import { useChatStore } from '../../store/chatStore.js';

const TYPES = [
  { label: 'Health', icon: Heart, color: 'text-rose-500', bg: 'bg-rose-50 hover:bg-rose-100 border-rose-200 hover:border-rose-300' },
  { label: 'Property', icon: Home, color: 'text-amber-500', bg: 'bg-amber-50 hover:bg-amber-100 border-amber-200 hover:border-amber-300' },
  { label: 'Motor', icon: Car, color: 'text-sky-500', bg: 'bg-sky-50 hover:bg-sky-100 border-sky-200 hover:border-sky-300' },
  { label: 'Travel', icon: Plane, color: 'text-violet-500', bg: 'bg-violet-50 hover:bg-violet-100 border-violet-200 hover:border-violet-300' },
  { label: 'Mobile', icon: Smartphone, color: 'text-teal-500', bg: 'bg-teal-50 hover:bg-teal-100 border-teal-200 hover:border-teal-300' },
  { label: 'Life', icon: Users, color: 'text-indigo-500', bg: 'bg-indigo-50 hover:bg-indigo-100 border-indigo-200 hover:border-indigo-300' },
];

export function IncidentTypeCard() {
  const selectIncidentType = useChatStore(s => s.selectIncidentType);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm overflow-hidden max-w-sm">
      <div className="bg-blue-600 px-4 py-3">
        <span className="text-white font-semibold text-sm">What type of incident are you claiming for?</span>
      </div>
      <div className="p-4 grid grid-cols-3 gap-2">
        {TYPES.map(({ label, icon: Icon, color, bg }) => (
          <button key={label} onClick={() => selectIncidentType(label)}
            className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 transition-colors ${bg}`}>
            <Icon size={20} className={color} />
            <span className="text-xs font-medium text-slate-700">{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
