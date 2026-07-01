import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { fraud as fraudApi } from '../lib/api';
import { RiskBadge, FraudBadge } from '../components/shared/StatusBadge';
import { PageLoader } from '../components/shared/Spinner';
import { formatCurrency, formatPercent } from '../lib/utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export function Fraud() {
  const nav = useNavigate();

  const { data: leaderboard, isLoading: lb } = useQuery({ queryKey: ['fraud-leaderboard'], queryFn: () => fraudApi.leaderboard(10) });
  const { data: byType, isLoading: bt } = useQuery({ queryKey: ['fraud-by-type'], queryFn: fraudApi.byIncidentType });
  const { data: analytics, isLoading: al } = useQuery({ queryKey: ['fraud-analytics'], queryFn: fraudApi.analytics });

  if (lb && bt && al) return <PageLoader />;

  const maxRate = Math.max(...(byType || []).map(d => d.fraud_rate || 0), 0.01);

  return (
    <div className="space-y-6">
      {/* Top row: charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Fraud rate by incident type */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Fraud Rate by Incident Type</h3>
          {bt ? <div className="h-48 flex items-center justify-center text-slate-400">Loading…</div> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byType || []} margin={{ left: -20 }}>
                <XAxis dataKey="incident_type" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={v => `${(v * 100).toFixed(0)}%`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={v => [`${(v * 100).toFixed(1)}%`, 'Fraud Rate']} contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="fraud_rate" radius={[4, 4, 0, 0]}>
                  {(byType || []).map((entry, i) => (
                    <Cell key={i} fill={entry.fraud_rate > 0.3 ? '#ef4444' : entry.fraud_rate > 0.15 ? '#f59e0b' : '#10b981'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Fraud claims vs total */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Fraud vs Total Claims by Type</h3>
          {bt ? <div className="h-48 flex items-center justify-center text-slate-400">Loading…</div> : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={byType || []} margin={{ left: -20 }}>
                <XAxis dataKey="incident_type" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12 }} />
                <Bar dataKey="total" fill="#bfdbfe" radius={[4, 4, 0, 0]} name="Total" />
                <Bar dataKey="fraud" fill="#ef4444" radius={[4, 4, 0, 0]} name="Fraud" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Risk Leaderboard */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">High-Risk Claims Leaderboard</h3>
        </div>
        {lb ? <PageLoader /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Rank', 'Claim ID', 'Customer', 'Risk Score', 'Band', 'Amount', 'Type', 'Severity', 'Fraud'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(leaderboard || []).map((item, i) => (
                  <tr key={item.claim_id} className="hover:bg-slate-50 cursor-pointer" onClick={() => nav(`/claims/${item.claim_id}`)}>
                    <td className="px-4 py-3 text-slate-500 font-medium">#{i + 1}</td>
                    <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">{item.claim_id}</td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{item.customer_id}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-red-500 rounded-full" style={{ width: `${(item.risk_score || 0) * 100}%` }} />
                        </div>
                        <span className="text-xs text-slate-600">{((item.risk_score || 0) * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><RiskBadge band={item.risk_band} /></td>
                    <td className="px-4 py-3 font-medium text-slate-800">{formatCurrency(item.claim?.claim_amount)}</td>
                    <td className="px-4 py-3 text-slate-700">{item.claim?.incident_type}</td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{item.claim?.incident_severity}</td>
                    <td className="px-4 py-3">{item.claim?.fraud_flag && <FraudBadge flagged />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Fraud Analytics */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">High-Fraud Customers</h3>
        </div>
        {al ? <PageLoader /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Customer ID', 'Fraud Rate', 'Fraud / Total', 'Avg Claim', 'Max Claim', 'Incident Types'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(analytics || []).slice(0, 20).map(a => (
                  <tr key={a.customer_id} className="hover:bg-slate-50 cursor-pointer" onClick={() => nav(`/customers/${a.customer_id}`)}>
                    <td className="px-4 py-3 font-mono text-xs text-blue-600">{a.customer_id}</td>
                    <td className="px-4 py-3">
                      <span className={`font-medium ${a.fraud_rate > 0.5 ? 'text-red-600' : a.fraud_rate > 0.2 ? 'text-orange-600' : 'text-yellow-600'}`}>
                        {formatPercent(a.fraud_rate)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{a.fraud_claims} / {a.total_claims}</td>
                    <td className="px-4 py-3 text-slate-700">{formatCurrency(a.avg_claim_amount)}</td>
                    <td className="px-4 py-3 text-slate-800 font-medium">{formatCurrency(a.max_claim_amount)}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{(a.incident_types || []).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
