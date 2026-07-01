import { useState } from 'react';
import { Send } from 'lucide-react';

export function TextInput({ onSend, disabled }) {
  const [value, setValue] = useState('');

  const send = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue('');
  };

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex items-end gap-2 px-4 py-3 bg-white border-t border-slate-200">
      <textarea
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={onKey}
        disabled={disabled}
        rows={1}
        placeholder={disabled ? 'Please use the options above…' : 'Type your message…'}
        className="flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
        style={{ maxHeight: '120px', overflowY: 'auto' }}
      />
      <button onClick={send} disabled={disabled || !value.trim()}
        className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white disabled:opacity-40 hover:bg-blue-700 transition-colors shrink-0">
        <Send size={16} />
      </button>
    </div>
  );
}
