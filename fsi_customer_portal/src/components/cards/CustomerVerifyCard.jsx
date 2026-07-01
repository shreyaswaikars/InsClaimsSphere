import { User, CheckCircle } from 'lucide-react';
import { useChatStore } from '../../store/chatStore.js';
import { formatCurrency } from '../../lib/utils.js';

export function CustomerVerifyCard({ cardData }) {
  const { customer } = cardData;
  const confirmCustomer = useChatStore(s => s.confirmCustomer);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm overflow-hidden max-w-sm">
      <div className="bg-blue-600 px-4 py-3 flex items-center gap-2">
        <User size={16} className="text-white" />
        <span className="text-white font-semibold text-sm">Is this you?</span>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
            <User size={18} className="text-blue-600" />
          </div>
          <div>
            <p className="font-semibold text-slate-800 text-sm">{customer.name || 'Customer'}</p>
            <p className="text-xs text-slate-500">ID: {customer.customer_id}</p>
          </div>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1.5">Active Policies</p>
          <div className="space-y-1.5">
            {customer.policies.map(p => (
              <div key={p.policy_id} className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                <span className="text-xs font-medium text-slate-700">{p.insurance_type}</span>
                <span className="text-xs text-slate-500">{formatCurrency(p.coverage_amount)}</span>
              </div>
            ))}
          </div>
        </div>
        <button onClick={confirmCustomer}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2.5 rounded-xl transition-colors">
          <CheckCircle size={16} />
          Yes, that's me
        </button>
      </div>
    </div>
  );
}
