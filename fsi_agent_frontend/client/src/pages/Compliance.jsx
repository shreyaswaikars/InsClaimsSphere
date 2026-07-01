import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { compliance as complianceApi } from '../lib/api';
import { OutcomeBadge, SeverityBadge } from '../components/shared/StatusBadge';
import { PageLoader } from '../components/shared/Spinner';
import { formatDateTime } from '../lib/utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';

const AUDIT_ACTIONS = ['', 'claim_submitted', 'decision_recorded', 'risk_assessed'];
const AUDIT_OUTCOMES = ['', 'approved', 'auto_approve', 'rejected', 'escalated', 'flagged_for_fraud', 'pending_more_info', 'referred_to_human'];

export function Compliance() {
  const [auditPage, setAuditPage] = useState(1);
  const [auditOutcome, setAuditOutcome] = useState('');
  const [auditAction, setAuditAction] = useState('');

  const { data: summary } = useQuery({ queryKey: ['compliance-summary'], queryFn: complianceApi.summary });
  const { data: rules, isLoading: rulesLoading } = useQuery({ queryKey: ['compliance-rules'], queryFn: complianceApi.rules });
  const { data: auditData, isLoading: auditLoading } = useQuery({
    queryKey: ['compliance-audit', auditOutcome, auditAction, auditPage],
    queryFn: () => complianceApi.auditLogs({ outcome: auditOutcome, action: auditAction, page: auditPage, limit: 15 }),
    keepPreviousData: true,
  });

  const outcomeEntries = Object.entries(summary?.summary || {}).sort((a, b) => b[1] - a[1]);
  const totalOutcomes = outcomeEntries.reduce((a, [, v]) => a + v, 0);

  return (
    <div className="space-y-6">
      {/* Outcome Summary KPIs */}
      {summary && outcomeEntries.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {outcomeEntries.map(([outcome, count]) => (
            <div key={outcome} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <div className="mb-1"><OutcomeBadge outcome={outcome} /></div>
              <p className="text-2xl font-bold text-slate-900 mt-2">{count?.toLocaleString()}</p>
              <p className="text-xs text-slate-400 mt-1">
                {totalOutcomes > 0 ? `${((count / totalOutcomes) * 100).toFixed(1)}% of decisions` : ''}
              </p>
            </div>
          ))}
        </div>
      )}

      <Tabs.Root defaultValue="rules">
        <Tabs.List className="flex gap-1 bg-white rounded-xl border border-slate-200 p-1 shadow-sm">
          {[['rules', 'Compliance Rules'], ['audit', 'Audit Log']].map(([v, l]) => (
            <Tabs.Trigger key={v} value={v}
              className="px-4 py-2 text-sm rounded-lg text-slate-600 data-[state=active]:bg-blue-600 data-[state=active]:text-white transition-colors">
              {l}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* Rules Table */}
        <Tabs.Content value="rules">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-4">
            {rulesLoading ? <PageLoader /> : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Rule Code', 'Category', 'Severity', 'Description', 'Action', 'Threshold', 'Active'].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(rules || []).map(rule => (
                    <tr key={rule.rule_code} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-slate-800">{rule.rule_code}</td>
                      <td className="px-4 py-3 text-slate-700 uppercase text-xs">{rule.category}</td>
                      <td className="px-4 py-3"><SeverityBadge severity={rule.severity} /></td>
                      <td className="px-4 py-3 text-slate-600 text-xs max-w-xs">{rule.description}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{rule.action}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{rule.threshold != null ? `$${rule.threshold?.toLocaleString()}` : '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`h-2 w-2 rounded-full inline-block ${rule.active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </Tabs.Content>

        {/* Audit Log */}
        <Tabs.Content value="audit">
          <div className="space-y-4 mt-4">
            <div className="flex flex-wrap gap-3">
              <select value={auditAction} onChange={e => { setAuditAction(e.target.value); setAuditPage(1); }}
                className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                {AUDIT_ACTIONS.map(a => <option key={a} value={a}>{a || 'All Actions'}</option>)}
              </select>
              <select value={auditOutcome} onChange={e => { setAuditOutcome(e.target.value); setAuditPage(1); }}
                className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                {AUDIT_OUTCOMES.map(o => <option key={o} value={o}>{o ? o.replace(/_/g, ' ') : 'All Outcomes'}</option>)}
              </select>
              {auditData && <span className="text-sm text-slate-400 self-center">{auditData.total?.toLocaleString()} entries</span>}
            </div>
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {auditLoading ? <PageLoader /> : (
                <>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        {['Audit ID', 'Claim', 'Customer', 'Action', 'Actor', 'Outcome', 'IP', 'Timestamp'].map(h => (
                          <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(auditData?.logs || []).map(log => (
                        <tr key={log.audit_id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono text-xs text-slate-400">{log.audit_id?.slice(0, 8)}…</td>
                          <td className="px-4 py-3 font-mono text-xs text-blue-600">{log.claim_id?.slice(0, 8)}…</td>
                          <td className="px-4 py-3 text-slate-600 text-xs">{log.customer_id}</td>
                          <td className="px-4 py-3">
                            <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-700 rounded">{log.action}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-600 text-xs">{log.actor}</td>
                          <td className="px-4 py-3"><OutcomeBadge outcome={log.outcome} /></td>
                          <td className="px-4 py-3 text-slate-400 text-xs font-mono">{log.ip_address}</td>
                          <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{formatDateTime(log.timestamp)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {auditData?.pages > 1 && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
                      <span className="text-sm text-slate-400">Page {auditData.page} of {auditData.pages}</span>
                      <div className="flex gap-2">
                        <button disabled={auditPage === 1} onClick={() => setAuditPage(p => p - 1)}
                          className="p-1.5 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50">
                          <ChevronLeft size={14} />
                        </button>
                        <button disabled={auditPage === auditData.pages} onClick={() => setAuditPage(p => p + 1)}
                          className="p-1.5 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50">
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
