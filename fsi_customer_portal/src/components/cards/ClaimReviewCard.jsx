import { FileCheck, ArrowLeft } from 'lucide-react';
import { useChatStore } from '../../store/chatStore.js';
import { formatCurrency } from '../../lib/utils.js';

export function ClaimReviewCard({ cardData }) {
  const { policy, incidentType, incidentSeverity, claimAmount, description, policeReport, pendingFiles } = cardData;
  const confirmSubmit = useChatStore(s => s.confirmSubmit);
  const goBack        = useChatStore(s => s.goBack);

  const rows = [
    ['Policy', `${policy?.insurance_type} (${policy?.policy_id})`],
    ['Incident Type', incidentType],
    ['Severity', incidentSeverity],
    ['Claim Amount', formatCurrency(parseFloat(claimAmount) || 0)],
    ['Police Report', policeReport ? 'Yes' : 'No'],
    ['Documents', `${Object.keys(pendingFiles || {}).length} file(s) attached`],
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm shadow-sm overflow-hidden max-w-sm w-full">
      <div className="bg-blue-600 px-4 py-3 flex items-center gap-2">
        <FileCheck size={16} className="text-white" />
        <span className="text-white font-semibold text-sm">Review Your Claim</span>
      </div>
      <div className="p-4 space-y-4">
        <div className="space-y-2">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between text-sm">
              <span className="text-slate-500">{label}</span>
              <span className="text-slate-800 font-medium text-right max-w-[55%] truncate">{value}</span>
            </div>
          ))}
        </div>
        {description && (
          <div className="bg-slate-50 rounded-xl px-3 py-2.5">
            <p className="text-xs text-slate-500 mb-1">Description</p>
            <p className="text-sm text-slate-700 leading-relaxed">{description}</p>
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={goBack}
            className="flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
            <ArrowLeft size={14} /> Back
          </button>
          <button onClick={confirmSubmit}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2.5 rounded-xl transition-colors">
            Submit Claim
          </button>
        </div>
      </div>
    </div>
  );
}
