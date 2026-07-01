import { CheckCircle, Loader2 } from 'lucide-react';

const STEPS = [
  'Submitting your claim',
  'Verifying your documents',
  'Reviewing your claim',
  'Finalizing your decision',
];

export function ProcessingCard({ cardData }) {
  const currentStep = cardData?.step ?? 0;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm overflow-hidden max-w-sm w-full">
      <div className="bg-blue-600 px-4 py-3">
        <span className="text-white font-semibold text-sm">Processing Your Claim</span>
      </div>
      <div className="p-4 space-y-3">
        {STEPS.map((label, i) => {
          const done = i < currentStep;
          const active = i === currentStep;
          return (
            <div key={i} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
              done ? 'bg-emerald-50' : active ? 'bg-blue-50' : 'bg-slate-50'
            }`}>
              {done
                ? <CheckCircle size={18} className="text-emerald-500 shrink-0" />
                : active
                  ? <Loader2 size={18} className="text-blue-500 animate-spin shrink-0" />
                  : <span className="h-[18px] w-[18px] rounded-full border-2 border-slate-300 shrink-0" />
              }
              <span className={`text-sm ${done ? 'text-emerald-700' : active ? 'text-blue-700 font-medium' : 'text-slate-400'}`}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
