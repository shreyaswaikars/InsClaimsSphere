export function QuickReplies({ options, onSelect }) {
  if (!options || options.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 px-4 pt-1 pb-2">
      {options.map(opt => (
        <button key={opt.value ?? opt.label} onClick={() => onSelect(opt.value ?? opt.label)}
          className="text-sm px-3 py-1.5 rounded-full border border-blue-300 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors">
          {opt.label}
        </button>
      ))}
    </div>
  );
}
