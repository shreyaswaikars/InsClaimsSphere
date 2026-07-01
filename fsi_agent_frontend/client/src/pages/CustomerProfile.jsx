import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { customers as customersApi } from '../lib/api';
import { OutcomeBadge, RiskBadge } from '../components/shared/StatusBadge';
import { PageLoader } from '../components/shared/Spinner';
import { formatCurrency, formatDate, formatDateTime } from '../lib/utils';
import { ArrowLeft, FileText, Brain, AlertTriangle, User } from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';

export function CustomerProfile() {
  const { id } = useParams();
  const nav = useNavigate();

  const { data: customer, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customersApi.get(id),
  });

  const { data: memories } = useQuery({
    queryKey: ['customer-memory', id],
    queryFn: () => customersApi.memory(id),
  });

  const { data: decisions } = useQuery({
    queryKey: ['customer-decisions', id],
    queryFn: () => customersApi.decisions(id),
  });

  if (isLoading) return <PageLoader />;
  if (!customer) return <div className="text-slate-400 p-6">Customer not found</div>;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button onClick={() => nav('/customers')} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500">
          <ArrowLeft size={16} />
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-mono">{customer.customer_id}</h2>
          <p className="text-sm text-slate-500">Age {customer.age} · {customer.social_class} · {customer.marital_status}</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Claims" value={customer.total_claims} />
        <StatCard label="Active Policies" value={customer.active_policies} />
        <StatCard label="Avg Claim" value={formatCurrency(customer.avg_claim_amount)} />
        <StatCard label="Fraud Claims" value={customer.fraud_claims} warn={customer.fraud_claims > 0} />
      </div>

      <Tabs.Root defaultValue="claims">
        <Tabs.List className="flex gap-1 bg-white rounded-xl border border-slate-200 p-1 shadow-sm">
          {[
            { value: 'claims', label: 'Claims History', icon: FileText },
            { value: 'decisions', label: 'Decisions', icon: User },
            { value: 'memory', label: 'Agent Memory', icon: Brain },
          ].map(({ value, label, icon: Icon }) => (
            <Tabs.Trigger key={value} value={value}
              className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg text-slate-600 data-[state=active]:bg-blue-600 data-[state=active]:text-white transition-colors">
              <Icon size={14} />{label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="claims">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Claim ID', 'Policy', 'Type', 'Amount', 'Status', 'Fraud'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(customer.claims || []).map(c => (
                  <tr key={c.claim_id} className="hover:bg-slate-50 cursor-pointer" onClick={() => nav(`/claims/${c.claim_id}`)}>
                    <td className="px-4 py-3 font-mono text-xs text-blue-600">{c.claim_id}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{c.policy_id}</td>
                    <td className="px-4 py-3 text-slate-700">{c.incident_type}</td>
                    <td className="px-4 py-3 text-slate-800 font-medium">{formatCurrency(c.claim_amount)}</td>
                    <td className="px-4 py-3"><span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">{c.status}</span></td>
                    <td className="px-4 py-3">{c.fraud_flag && <span className="text-red-600 text-xs flex items-center gap-1"><AlertTriangle size={10} />Flagged</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Tabs.Content>

        <Tabs.Content value="decisions">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {['Claim ID', 'Outcome', 'Risk', 'Confidence', 'Compliance', 'Date'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(decisions || []).map(d => (
                  <tr key={d.decision_id} className="hover:bg-slate-50 cursor-pointer" onClick={() => nav(`/claims/${d.claim_id}`)}>
                    <td className="px-4 py-3 font-mono text-xs text-blue-600">{d.claim_id}</td>
                    <td className="px-4 py-3"><OutcomeBadge outcome={d.outcome} /></td>
                    <td className="px-4 py-3"><RiskBadge band={d.risk_band} /></td>
                    <td className="px-4 py-3 text-slate-800">{d.confidence_score != null ? `${(d.confidence_score * 100).toFixed(0)}%` : '—'}</td>
                    <td className="px-4 py-3 text-slate-700">{d.compliance_status}</td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{formatDateTime(d.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Tabs.Content>

        <Tabs.Content value="memory">
          <div className="mt-4 space-y-3">
            {(memories || []).length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-400">No agent memory for this customer</div>
            ) : (memories || []).map((m, i) => (
              <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium px-2 py-0.5 bg-purple-50 text-purple-700 rounded">{m.agent}</span>
                  <span className="text-xs text-slate-400">{formatDateTime(m.created_at)} · {m.claim_id}</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{m.content}</p>
              </div>
            ))}
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}

function StatCard({ label, value, warn }) {
  return (
    <div className={`bg-white rounded-xl border shadow-sm p-4 ${warn ? 'border-red-200' : 'border-slate-200'}`}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${warn ? 'text-red-600' : 'text-slate-900'}`}>{value ?? '—'}</p>
    </div>
  );
}
