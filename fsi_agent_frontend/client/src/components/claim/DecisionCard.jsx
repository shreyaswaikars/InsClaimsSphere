import { OutcomeBadge, RiskBadge, ComplianceBadge, FraudBadge } from '../shared/StatusBadge';
import { formatCurrency, formatDateTime } from '../../lib/utils';
import { AlertCircle, User } from 'lucide-react';
import * as Progress from '@radix-ui/react-progress';

export function DecisionCard({ decision }) {
  if (!decision) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h3 className="font-semibold text-slate-800 mb-2">Decision</h3>
        <p className="text-sm text-slate-400">No decision yet. Click "Process Claim" to run agents.</p>
      </div>
    );
  }

  const conf = Math.round((decision.confidence_score || 0) * 100);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
      <div className="flex items-start justify-between">
        <h3 className="font-semibold text-slate-800">Decision</h3>
        <span className="text-xs text-slate-400">{formatDateTime(decision.created_at)}</span>
      </div>

      <div className="flex flex-wrap gap-2">
        <OutcomeBadge outcome={decision.outcome} />
        <RiskBadge band={decision.risk_band} />
        <ComplianceBadge status={decision.compliance_status} />
        {decision.fraud_flagged && <FraudBadge flagged />}
        {decision.requires_human_review && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
            <User size={10} /> Human Review
          </span>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <p className="text-xs text-slate-500">Confidence Score</p>
          <p className="text-xs font-semibold text-slate-700">{conf}%</p>
        </div>
        <Progress.Root className="h-2 bg-slate-100 rounded-full overflow-hidden" value={conf}>
          <Progress.Indicator
            className={`h-full rounded-full transition-all duration-500 ${conf >= 70 ? 'bg-emerald-500' : conf >= 40 ? 'bg-yellow-500' : 'bg-red-500'}`}
            style={{ width: `${conf}%` }}
          />
        </Progress.Root>
      </div>

      {decision.rationale && (
        <div className="bg-slate-50 rounded-lg p-3">
          <p className="text-xs text-slate-500 mb-1">Rationale</p>
          <p className="text-sm text-slate-700 leading-relaxed">{decision.rationale}</p>
        </div>
      )}

      {decision.mongo_context && (
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Total Claims" value={decision.mongo_context.total_claims} />
          <Stat label="Active Policies" value={decision.mongo_context.active_policies} />
          <Stat label="Fraud Rate" value={decision.mongo_context.fraud_rate != null ? `${(decision.mongo_context.fraud_rate * 100).toFixed(0)}%` : '—'} />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="bg-slate-50 rounded-lg p-2 text-center">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-sm font-semibold text-slate-800">{value ?? '—'}</p>
    </div>
  );
}
