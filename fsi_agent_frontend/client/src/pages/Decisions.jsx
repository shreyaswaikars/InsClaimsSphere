import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { decisions as decisionsApi } from '../lib/api';
import { OutcomeBadge, RiskBadge, ComplianceBadge, FraudBadge } from '../components/shared/StatusBadge';
import { PageLoader } from '../components/shared/Spinner';
import { formatDateTime, formatPercent } from '../lib/utils';
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, User } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const OUTCOMES = ['', 'approved', 'auto_approve', 'rejected', 'escalated', 'flagged_for_fraud', 'pending_more_info', 'referred_to_human'];
const RISK_BANDS = ['', 'low', 'medium', 'high'];

const OUTCOME_PIE_COLORS = {
  approved:          '#10b981',
  auto_approve:      '#34d399',
  rejected:          '#ef4444',
  escalated:         '#f97316',
  flagged_for_fraud: '#dc2626',
  pending_more_info: '#eab308',
  referred_to_human: '#8b5cf6',
};

export function Decisions() {
  const nav = useNavigate();
  const [page, setPage] = useState(1);
  const [outcome, setOutcome] = useState('');
  const [riskBand, setRiskBand] = useState('');
  const [fraudFlag, setFraudFlag] = useState('');
  const [humanReview, setHumanReview] = useState('');
  const [expanded, setExpanded] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['decisions', { outcome, riskBand, fraudFlag, humanReview, page }],
    queryFn: () => decisionsApi.list({ outcome, risk_band: riskBand, fraud_flagged: fraudFlag || undefined, human_review: humanReview || undefined, page, limit: 15 }),
    keepPreviousData: true,
  });

  const { data: stats } = useQuery({ queryKey: ['decision-stats'], queryFn: decisionsApi.stats });

  return (
    <div className="space-y-6">
      {/* Stats row */}
      {stats && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-semibold text-slate-800 mb-3 text-sm">By Outcome</h3>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={stats.byOutcome.map(d => ({ name: d.outcome, value: d.count }))}
                  dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} innerRadius={35}>
                  {stats.byOutcome.map(d => (
                    <Cell key={d.outcome} fill={OUTCOME_PIE_COLORS[d.outcome] || '#94a3b8'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="font-semibold text-slate-800 mb-3 text-sm">By Risk Band</h3>
            <div className="space-y-2 mt-4">
              {stats.byRiskBand.map(d => (
                <div key={d.risk_band} className="flex items-center gap-3">
                  <RiskBadge band={d.risk_band} />
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full"
                      style={{ width: `${(d.count / stats.total) * 100}%`, background: d.risk_band === 'high' ? '#ef4444' : d.risk_band === 'medium' ? '#f59e0b' : '#10b981' }} />
                  </div>
                  <span className="text-sm text-slate-700 font-medium w-8 text-right">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-center">
            <p className="text-sm text-slate-500">Average Confidence</p>
            <p className="text-4xl font-bold text-slate-900 mt-1">{((stats.avgConfidence || 0) * 100).toFixed(1)}%</p>
            <p className="text-xs text-slate-400 mt-1">{stats.total} total decisions</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap gap-3">
        <select value={outcome} onChange={e => { setOutcome(e.target.value); setPage(1); }}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none">
          {OUTCOMES.map(o => <option key={o} value={o}>{o ? o.replace(/_/g, ' ') : 'All Outcomes'}</option>)}
        </select>
        <select value={riskBand} onChange={e => { setRiskBand(e.target.value); setPage(1); }}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none">
          {RISK_BANDS.map(r => <option key={r} value={r}>{r || 'All Risk Bands'}</option>)}
        </select>
        <select value={fraudFlag} onChange={e => { setFraudFlag(e.target.value); setPage(1); }}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none">
          <option value="">All Fraud Status</option>
          <option value="true">Fraud Flagged</option>
          <option value="false">No Fraud</option>
        </select>
        <select value={humanReview} onChange={e => { setHumanReview(e.target.value); setPage(1); }}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none">
          <option value="">All Review Status</option>
          <option value="true">Human Review Required</option>
          <option value="false">Auto-decided</option>
        </select>
        {data && <span className="text-sm text-slate-400 ml-auto">{data.total} decisions</span>}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? <PageLoader /> : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['', 'Decision ID', 'Claim', 'Customer', 'Outcome', 'Risk', 'Confidence', 'Compliance', 'Flags', 'Date'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(data?.decisions || []).map(d => (
                  <>
                    <tr key={d.decision_id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <button onClick={() => setExpanded(expanded === d.decision_id ? null : d.decision_id)}
                          className="p-1 rounded hover:bg-slate-100 text-slate-400">
                          {expanded === d.decision_id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{d.decision_id?.slice(0, 8)}…</td>
                      <td className="px-4 py-3">
                        <button onClick={() => nav(`/claims/${d.claim_id}`)} className="font-mono text-xs text-blue-600 hover:underline">{d.claim_id}</button>
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => nav(`/customers/${d.customer_id}`)} className="text-xs text-slate-600 hover:text-blue-600 flex items-center gap-1">
                          <User size={10} />{d.customer_id}
                        </button>
                      </td>
                      <td className="px-4 py-3"><OutcomeBadge outcome={d.outcome} /></td>
                      <td className="px-4 py-3"><RiskBadge band={d.risk_band} /></td>
                      <td className="px-4 py-3 text-slate-800 text-xs">{d.confidence_score != null ? `${(d.confidence_score * 100).toFixed(0)}%` : '—'}</td>
                      <td className="px-4 py-3"><ComplianceBadge status={d.compliance_status} /></td>
                      <td className="px-4 py-3 flex gap-1">
                        {d.fraud_flagged && <FraudBadge flagged />}
                        {d.requires_human_review && <span className="text-xs px-1.5 py-0.5 bg-purple-50 text-purple-700 rounded">Review</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs">{formatDateTime(d.created_at)}</td>
                    </tr>
                    {expanded === d.decision_id && (
                      <tr key={`${d.decision_id}-exp`}>
                        <td colSpan={10} className="px-6 py-4 bg-slate-50 border-b border-slate-100">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs text-slate-500 mb-1">Rationale</p>
                              <p className="text-sm text-slate-700 leading-relaxed">{d.rationale}</p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-500 mb-1">Agents Consulted</p>
                              <div className="flex flex-wrap gap-1">
                                {(d.agents_consulted || []).map(a => (
                                  <span key={a} className="text-xs px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded">{a.replace(/_/g, ' ')}</span>
                                ))}
                              </div>
                              {d.mongo_context && (
                                <div className="mt-2 flex gap-3 text-xs text-slate-500">
                                  <span>Claims: {d.mongo_context.total_claims}</span>
                                  <span>Policies: {d.mongo_context.active_policies}</span>
                                  <span>Fraud Rate: {formatPercent(d.mongo_context.fraud_rate)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
            {data?.pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
                <span className="text-sm text-slate-400">Page {data.page} of {data.pages}</span>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                    className="p-1.5 rounded border border-slate-200 disabled:opacity-40">
                    <ChevronLeft size={14} />
                  </button>
                  <button disabled={page === data.pages} onClick={() => setPage(p => p + 1)}
                    className="p-1.5 rounded border border-slate-200 disabled:opacity-40">
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
