import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { claims as claimsApi } from '../lib/api';
import { DocumentChecklist } from '../components/claim/DocumentChecklist';
import { AgentTrace } from '../components/claim/AgentTrace';
import { DecisionCard } from '../components/claim/DecisionCard';
import { ProcessClaimModal } from '../components/claim/ProcessClaimModal';
import { OutcomeBadge, RiskBadge, FraudBadge } from '../components/shared/StatusBadge';
import { PageLoader } from '../components/shared/Spinner';
import { formatCurrency, formatDate } from '../lib/utils';
import { ArrowLeft, User } from 'lucide-react';

export function ClaimDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data: claim, isLoading: claimLoading } = useQuery({
    queryKey: ['claim', id],
    queryFn: () => claimsApi.get(id),
  });

  const { data: decisionData, isLoading: decisionLoading } = useQuery({
    queryKey: ['claim-decision', id],
    queryFn: () => claimsApi.decision(id),
    refetchInterval: 10000,
  });

  if (claimLoading) return <PageLoader />;
  if (!claim) return <div className="text-slate-400 p-6">Claim not found</div>;

  const decision = decisionData?.decision;
  const handoffs = decisionData?.handoffs || [];

  return (
    <div className="space-y-5">
      {/* Back + header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          <button onClick={() => nav('/claims')} className="mt-1 p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors">
            <ArrowLeft size={16} />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900 font-mono">{claim.claim_id}</h2>
              {claim.fraud_flag && <FraudBadge flagged />}
              {decision && <OutcomeBadge outcome={decision.outcome} />}
              {(decision || claim.risk_assessment) && <RiskBadge band={decision?.risk_band || claim.risk_assessment?.risk_band} />}
            </div>
            <p className="text-sm text-slate-500 mt-1">{claim.incident_type} · {claim.incident_severity} · {claim.customer_id}</p>
          </div>
        </div>
        <ProcessClaimModal claimId={id} onComplete={() => qc.invalidateQueries({ queryKey: ['claim-decision', id] })} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Left: claim details */}
        <div className="xl:col-span-2 space-y-5">
          {/* Claim info */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-semibold text-slate-800 mb-4">Claim Details</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <Field label="Claim Amount" value={formatCurrency(claim.claim_amount)} big />
              <Field label="Incident Type" value={claim.incident_type} />
              <Field label="Severity" value={claim.incident_severity} />
              <Field label="Policy ID" value={claim.policy_id} mono />
              <Field label="Status" value={claim.status} />
              <Field label="Police Report" value={claim.police_report ? 'Yes' : 'No'} />
              {claim.policy && (
                <>
                  <Field label="Insurance Type" value={claim.policy.insurance_type} />
                  <Field label="Coverage" value={formatCurrency(claim.policy.coverage_amount)} />
                  <Field label="Policy Status" value={claim.policy.status} />
                </>
              )}
            </div>
          </div>

          {/* Customer summary */}
          {claim.customer && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-800">Customer</h3>
                <button onClick={() => nav(`/customers/${claim.customer_id}`)}
                  className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                  <User size={11} /> View Profile
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Field label="Customer ID" value={claim.customer_id} mono />
                <Field label="Age" value={claim.customer.age} />
                <Field label="Social Class" value={claim.customer.social_class} />
                <Field label="Education" value={claim.customer.education} />
              </div>
            </div>
          )}

          {/* Agent Trace */}
          <AgentTrace handoffs={handoffs} decision={decision} />
        </div>

        {/* Right: sidebar */}
        <div className="space-y-5">
          <DecisionCard decision={decision} />
          <DocumentChecklist incidentType={claim.incident_type} submittedDocs={claim.doc_types_submitted || []} />

          {/* Fraud Case */}
          {claim.fraud_case && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h3 className="font-semibold text-slate-800 mb-3">Fraud Case</h3>
              <div className="space-y-2">
                <Field label="Fraud Type" value={claim.fraud_case.fraud_type} />
                <Field label="Risk Score" value={claim.fraud_case.risk_score != null ? `${(claim.fraud_case.risk_score * 100).toFixed(0)}%` : '—'} />
                {claim.fraud_case.indicators?.length > 0 && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Indicators</p>
                    <div className="flex flex-wrap gap-1">
                      {claim.fraud_case.indicators.map(i => (
                        <span key={i} className="text-xs px-2 py-0.5 bg-red-50 text-red-700 rounded">{i}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, big, mono }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`mt-0.5 ${big ? 'text-lg font-bold text-slate-900' : 'text-sm font-medium text-slate-800'} ${mono ? 'font-mono text-xs' : ''}`}>
        {value ?? '—'}
      </p>
    </div>
  );
}
