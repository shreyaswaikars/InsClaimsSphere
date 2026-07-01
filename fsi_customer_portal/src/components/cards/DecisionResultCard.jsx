import { CheckCircle, Clock, XCircle, RotateCcw } from 'lucide-react';
import { useChatStore } from '../../store/chatStore.js';

const APPROVED_OUTCOMES = ['approved', 'auto_approve'];
const REVIEW_OUTCOMES   = ['escalated', 'referred_to_human', 'pending_more_info', 'flagged_for_fraud'];

function getOutcomeDisplay(outcome) {
  if (APPROVED_OUTCOMES.includes(outcome)) {
    return {
      icon: CheckCircle,
      color: 'text-emerald-500',
      bg: 'bg-emerald-50 border-emerald-200',
      header: 'bg-emerald-600',
      title: 'Claim Approved',
      message: 'Your claim has been approved. Our team will contact you regarding next steps and payment processing.',
    };
  }
  if (outcome === 'rejected') {
    return {
      icon: XCircle,
      color: 'text-red-500',
      bg: 'bg-red-50 border-red-200',
      header: 'bg-red-600',
      title: 'Claim Not Approved',
      message: 'Your claim could not be approved at this time. Our team will follow up with more details.',
    };
  }
  return {
    icon: Clock,
    color: 'text-amber-500',
    bg: 'bg-amber-50 border-amber-200',
    header: 'bg-amber-500',
    title: 'Claim Under Review',
    message: 'Your claim is under review. A specialist will contact you within 2 business days.',
  };
}

export function DecisionResultCard({ cardData }) {
  const { decision } = cardData;
  const restart = useChatStore(s => s.restart);
  const display = getOutcomeDisplay(decision?.outcome);
  const Icon = display.icon;

  return (
    <div className={`border rounded-2xl rounded-bl-sm shadow-sm overflow-hidden max-w-sm w-full ${display.bg}`}>
      <div className={`${display.header} px-4 py-3 flex items-center gap-2`}>
        <Icon size={16} className="text-white" />
        <span className="text-white font-semibold text-sm">{display.title}</span>
      </div>
      <div className="p-4 space-y-3">
        <p className="text-sm text-slate-700 leading-relaxed">{display.message}</p>
        {decision?.rationale && (
          <div className="bg-white/70 rounded-xl px-3 py-2.5 border border-white">
            <p className="text-xs font-medium text-slate-500 mb-1">Details</p>
            <p className="text-sm text-slate-700 leading-relaxed">{decision.rationale}</p>
          </div>
        )}
        <button onClick={restart}
          className="w-full flex items-center justify-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-sm font-medium py-2.5 rounded-xl transition-colors">
          <RotateCcw size={14} />
          File Another Claim
        </button>
      </div>
    </div>
  );
}
