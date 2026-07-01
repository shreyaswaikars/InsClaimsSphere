import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { customers as customersApi } from '../lib/api';
import { PageLoader } from '../components/shared/Spinner';
import { formatCurrency } from '../lib/utils';
import { Eye, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';

export function Customers() {
  const nav = useNavigate();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page],
    queryFn: () => customersApi.list({ page, limit: 20 }),
    keepPreviousData: true,
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? <PageLoader /> : (
          <>
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-800">All Customers</h3>
              <span className="text-sm text-slate-400">{data?.total} total</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    {['Customer ID', 'Age', 'Social Class', 'Education', 'Claims', 'Active Policies', 'Avg Claim', 'Fraud Claims', ''].map(h => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.customers || []).map(c => (
                    <tr key={c.customer_id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-blue-600 font-medium">{c.customer_id}</td>
                      <td className="px-4 py-3 text-slate-700">{c.age}</td>
                      <td className="px-4 py-3 text-slate-700">{c.social_class}</td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{c.education}</td>
                      <td className="px-4 py-3 text-slate-800 font-medium">{c.total_claims}</td>
                      <td className="px-4 py-3 text-slate-700">{c.active_policies}</td>
                      <td className="px-4 py-3 text-slate-800">{formatCurrency(c.avg_claim_amount)}</td>
                      <td className="px-4 py-3">
                        {c.fraud_claims > 0 ? (
                          <span className="flex items-center gap-1 text-red-600 font-medium text-xs">
                            <AlertTriangle size={12} /> {c.fraud_claims}
                          </span>
                        ) : (
                          <span className="text-emerald-600 text-xs">0</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => nav(`/customers/${c.customer_id}`)}
                          className="p-1.5 rounded hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors">
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
