import { Shield } from 'lucide-react';

export function BotMessage({ children }) {
  return (
    <div className="flex items-end gap-2 px-4 py-1">
      <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
        <Shield size={14} className="text-white" />
      </div>
      <div className="max-w-[75%] bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm text-sm text-slate-700 leading-relaxed">
        {children}
      </div>
    </div>
  );
}
