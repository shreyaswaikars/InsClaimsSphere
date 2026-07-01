import { useQuery } from '@tanstack/react-query';
import { dashboard } from '../lib/api';
import { KpiCard } from '../components/shared/KpiCard';
import { OutcomeBadge, RiskBadge } from '../components/shared/StatusBadge';
import { PageLoader } from '../components/shared/Spinner';
import { useLiveStore } from '../store/liveStore';
import { formatCurrency, formatDateTime } from '../lib/utils';
import { FileText, AlertTriangle, CheckCircle, TrendingUp, Activity } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useNavigate } from 'react-router-dom';

const OUTCOME_PIE_COLORS = {
  approved:         '#10b981',
  auto_approve:     '#34d399',
  rejected:         '#ef4444',
  escalated:        '#f97316',
  flagged_for_fraud:'#dc2626',
  pending_more_info:'#eab308',
  referred_to_human:'#8b5cf6',
};

const RISK_COLORS = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' };

export function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: dashboard.summary, refetchInterval: 30000 });
  const liveClaims = useLiveStore(s => s.liveClaims);
  const nav = useNavigate();

  if (isLoading) return <PageLoader />;

  const { kpis, statusBreakdown, outcomeSummary, riskBreakdown, riskLeaderboard, recentDecisions } = data || {};

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <KpiCard title="Total Claims" value={kpis?.totalClaims?.toLocaleString()} icon={FileText} color="blue" sub={`${kpis?.activeClaims?.toLocaleString()} active`} />
        <KpiCard title="Approval Rate" value={`${kpis?.approvalRate}%`} icon={CheckCircle} color="green" sub={`${kpis?.totalDecisions?.toLocaleString()} decisions`} />
        <KpiCard title="Fraud Flagged" value={kpis?.fraudFlagged?.toLocaleString()} icon={AlertTriangle} color="red" />
        <KpiCard title="Avg Confidence" value={`${kpis?.avgConfidence}%`} icon={TrendingUp} color="purple" />
        <KpiCard title="Active Claims" value={kpis?.activeClaims?.toLocaleString()} icon={Activity} color="orange" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Decision Outcomes */}
        <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Decision Outcomes</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={outcomeSummary || []} margin={{ top: 0, right: 0, left: -10, bottom: 40 }}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" interval={0} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 12 }} formatter={v => [v.toLocaleString(), 'Count']} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {(outcomeSummary || []).map(entry => (
                  <Cell key={entry.name} fill={OUTCOME_PIE_COLORS[entry.name] || '#94a3b8'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Risk Band Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Risk Distribution</h3>
          {riskBreakdown?.length ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={riskBreakdown} dataKey="value" nameKey="name"
                    cx="50%" cy="50%" outerRadius={65} innerRadius={40}>
                    {(riskBreakdown || []).map(r => (
                      <Cell key={r.name} fill={RISK_COLORS[r.name] || '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12 }} formatter={v => [v.toLocaleString(), 'Claims']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {(riskBreakdown || []).map(r => (
                  <div key={r.name} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: RISK_COLORS[r.name] }} />
                      <span className="capitalize text-slate-600">{r.name} risk</span>
                    </div>
                    <span className="text-slate-700 font-medium">{r.value?.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-400 text-center py-8">No risk data yet</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* High-Risk Claims Leaderboard */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 mb-3">High-Risk Claims</h3>
          {riskLeaderboard?.length ? (
            <div className="space-y-2">
              {riskLeaderboard.slice(0, 5).map(item => (
                <div key={item.claim_id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                  onClick={() => nav(`/claims/${item.claim_id}`)}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-blue-600 font-medium truncate">{item.claim_id}</span>
                      <RiskBadge band={item.risk_band} />
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{item.claim?.incident_type} · {item.claim?.incident_severity}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-slate-800">{formatCurrency(item.claim?.claim_amount)}</p>
                    <p className="text-xs text-slate-400">{((item.risk_score || 0) * 100).toFixed(0)}% risk</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-6">No high-risk claims</p>
          )}
        </div>

        {/* Recent Decisions */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-800">Recent Decisions</h3>
            {liveClaims.length > 0 && (
              <span className="text-xs text-emerald-600 font-medium animate-pulse">{liveClaims.length} live</span>
            )}
          </div>
          <div className="space-y-1.5">
            {liveClaims.slice(0, 2).map(c => (
              <div key={c.claim_id} className="flex items-center gap-2 px-2 py-1.5 bg-blue-50 rounded-lg text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-400 animate-pulse shrink-0" />
                <span className="text-blue-700 font-medium">NEW</span>
                <span className="text-blue-600 truncate">{c.claim_id} — {c.incident_type}</span>
              </div>
            ))}
            {(recentDecisions || []).map(d => (
              <div key={d.decision_id}
                className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors"
                onClick={() => nav(`/claims/${d.claim_id}`)}>
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <span className="text-xs font-mono text-slate-500 truncate max-w-[120px]">{d.claim_id}</span>
                  <OutcomeBadge outcome={d.outcome} />
                </div>
                <span className="text-xs text-slate-400 shrink-0">{formatDateTime(d.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
