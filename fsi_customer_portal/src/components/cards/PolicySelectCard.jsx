import { Shield } from 'lucide-react';
import { useChatStore } from '../../store/chatStore.js';
import { formatCurrency } from '../../lib/utils.js';

export function PolicySelectCard({ cardData }) {
  const { policies } = cardData;
  const selectPolicy = useChatStore(s => s.selectPolicy);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm overflow-hidden max-w-sm">
      <div className="bg-blue-600 px-4 py-3 flex items-center gap-2">
        <Shield size={16} className="text-white" />
        <span className="text-white font-semibold text-sm">Select a Policy</span>
      </div>
      <div className="p-4 space-y-2">
        {policies.map(p => (
          <button key={p.policy_id} onClick={() => selectPolicy(p)}
            className="w-full flex items-center justify-between bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl px-4 py-3 text-left transition-colors">
            <div>
              <p className="text-sm font-semibold text-slate-800">{p.insurance_type}</p>
              <p className="text-xs text-slate-500">{p.policy_id}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-blue-600">{formatCurrency(p.coverage_amount)}</p>
              <p className="text-xs text-slate-400">coverage</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
