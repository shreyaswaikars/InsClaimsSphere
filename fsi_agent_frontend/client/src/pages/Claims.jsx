import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { claims as claimsApi } from '../lib/api';
import { OutcomeBadge, RiskBadge, FraudBadge } from '../components/shared/StatusBadge';
import { PageLoader } from '../components/shared/Spinner';
import { formatCurrency, CLAIM_STATUS_LABELS } from '../lib/utils';
import { Search, ChevronLeft, ChevronRight, Eye } from 'lucide-react';

const STATUSES = [{ value: '', label: 'All Status' }, { value: 'A', label: 'Active' }, { value: 'D', label: 'Declined' }];
const TYPES = ['', 'Health', 'Life', 'Mobile', 'Motor', 'Property', 'Travel'];

export function Claims() {
  const nav = useNavigate();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [incidentType, setIncidentType] = useState('');
  const [fraudFlag, setFraudFlag] = useState('');

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['claims', { status, incidentType, fraudFlag, page }],
    queryFn: () => claimsApi.list({ status, incident_type: incidentType, fraud_flag: fraudFlag || undefined, page, limit: 20 }),
    keepPreviousData: true,
  });

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 flex-1 min-w-48">
          <Search size={14} className="text-slate-400" />
          <span className="text-sm text-slate-400">Filter:</span>
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
          {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={incidentType} onChange={e => { setIncidentType(e.target.value); setPage(1); }}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
          {TYPES.map(t => <option key={t} value={t}>{t || 'All Types'}</option>)}
        </select>
        <select value={fraudFlag} onChange={e => { setFraudFlag(e.target.value); setPage(1); }}
          className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">All Fraud Status</option>
          <option value="true">Fraud Flagged</option>
          <option value="false">No Fraud Flag</option>
        </select>
        {data && (
          <span className="text-sm text-slate-400 ml-auto">{data.total} claims</span>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? <PageLoader /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    {['Claim ID', 'Customer', 'Type', 'Severity', 'Amount', 'Status', 'Decision', 'Risk', 'Flags', ''].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.claims || []).map(claim => (
                    <tr key={claim.claim_id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-blue-600 font-medium">{claim.claim_id}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{claim.customer_id}</td>
                      <td className="px-4 py-3 text-slate-700">{claim.incident_type}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{claim.incident_severity}</td>
                      <td className="px-4 py-3 text-slate-800 font-medium">{formatCurrency(claim.claim_amount)}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">{CLAIM_STATUS_LABELS[claim.status] || claim.status}</span>
                      </td>
                      <td className="px-4 py-3">
                        <OutcomeBadge outcome={claim.latestDecision?.outcome} />
                      </td>
                      <td className="px-4 py-3">
                        <RiskBadge band={claim.riskAssessment?.risk_band || claim.latestDecision?.risk_band} />
                      </td>
                      <td className="px-4 py-3">
                        {claim.fraud_flag && <FraudBadge flagged />}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => nav(`/claims/${claim.claim_id}`)}
                          className="p-1.5 rounded hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors">
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data?.pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
                <span className="text-sm text-slate-400">Page {data.page} of {data.pages}</span>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                    className="p-1.5 rounded border border-slate-200 disabled:opacity-40 hover:bg-slate-50">
                    <ChevronLeft size={14} />
                  </button>
                  <button disabled={page === data.pages} onClick={() => setPage(p => p + 1)}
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
  );
}
