import * as Dialog from '@radix-ui/react-dialog';
import { X, Play, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { claims as claimsApi } from '../../lib/api';
import { useAgentPoll } from '../../hooks/useAgentPoll';

const AGENT_STEPS = [
  { key: 'customer_service_agent', label: 'Customer Service Agent' },
  { key: 'claims_agent',           label: 'Claims Assessment' },
  { key: 'fraud_agent',            label: 'Fraud Investigation' },
  { key: 'risk_assessment_agent',  label: 'Risk Assessment' },
  { key: 'advisory_agent',         label: 'Advisory Generation' },
  { key: 'compliance_agent',       label: 'Compliance Check' },
  { key: 'decision_orchestrator',  label: 'Final Decision' },
];

export function ProcessClaimModal({ claimId, onComplete }) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState(null);

  const { job, decision, polling, startPolling } = useAgentPoll(claimId, open);

  const consulted = decision?.decision?.agents_consulted || [];
  const isDone = job?.status === 'completed' || job?.status === 'failed';

  async function handleProcess() {
    setError(null);
    try {
      await claimsApi.process(claimId);
      setStarted(true);
      startPolling();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    }
  }

  function handleClose() {
    setOpen(false);
    if (isDone && onComplete) onComplete();
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
          <Play size={14} /> Process Claim
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 z-40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] bg-white rounded-2xl shadow-2xl z-50 p-6 focus:outline-none">
          <div className="flex items-center justify-between mb-5">
            <Dialog.Title className="text-lg font-semibold text-slate-800">Run AI Agents</Dialog.Title>
            <Dialog.Close asChild>
              <button onClick={handleClose} className="p-1 rounded hover:bg-slate-100 text-slate-400">
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>

          <p className="text-sm text-slate-500 mb-5">Claim <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs">{claimId}</code> will be processed through 6 specialist agents.</p>

          {/* Agent steps */}
          <div className="space-y-2 mb-5">
            {AGENT_STEPS.map((step, idx) => {
              const done = consulted.includes(step.key);
              const active = polling && !done && consulted.length === idx;

              return (
                <div key={step.key} className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${done ? 'bg-emerald-50' : active ? 'bg-blue-50' : 'bg-slate-50'}`}>
                  {done ? (
                    <CheckCircle size={14} className="text-emerald-500 shrink-0" />
                  ) : active ? (
                    <Loader2 size={14} className="text-blue-500 animate-spin shrink-0" />
                  ) : (
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-slate-300 shrink-0" />
                  )}
                  <span className={done ? 'text-emerald-700 font-medium' : active ? 'text-blue-700 font-medium' : 'text-slate-500'}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 bg-red-50 text-red-700 rounded-lg px-3 py-2 text-sm">
              <XCircle size={14} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {isDone && decision?.decision && (
            <div className="mb-4 bg-emerald-50 rounded-lg px-3 py-2 text-sm text-emerald-700">
              Decision: <strong className="capitalize">{decision.decision.outcome?.replace(/_/g, ' ')}</strong>
              {' '}· Confidence: {((decision.decision.confidence_score || 0) * 100).toFixed(0)}%
            </div>
          )}

          {job?.status === 'failed' && (
            <div className="mb-4 bg-red-50 rounded-lg px-3 py-2 text-sm text-red-700">
              Orchestration failed. Check Python environment and AWS credentials.
            </div>
          )}

          <div className="flex justify-end gap-3">
            <Dialog.Close asChild>
              <button onClick={handleClose} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                {isDone ? 'Close' : 'Cancel'}
              </button>
            </Dialog.Close>
            {!started && (
              <button onClick={handleProcess} className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2">
                <Play size={14} /> Start Agents
              </button>
            )}
            {polling && !isDone && (
              <button disabled className="px-4 py-2 bg-blue-100 text-blue-400 text-sm font-medium rounded-lg flex items-center gap-2 cursor-not-allowed">
                <Loader2 size={14} className="animate-spin" /> Running…
              </button>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
