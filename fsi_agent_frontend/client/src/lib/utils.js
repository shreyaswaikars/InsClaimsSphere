import { clsx } from 'clsx';

export function cn(...inputs) {
  return clsx(inputs);
}

export function formatCurrency(val) {
  if (val == null) return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(val);
}

export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatPercent(val, decimals = 1) {
  if (val == null) return '—';
  return `${(val * 100).toFixed(decimals)}%`;
}

export const CLAIM_STATUS_LABELS = {
  A: 'Active',
  D: 'Declined',
};

export const OUTCOME_COLORS = {
  approved: 'bg-emerald-100 text-emerald-800',
  auto_approve: 'bg-emerald-200 text-emerald-900',
  rejected: 'bg-red-100 text-red-800',
  escalated: 'bg-orange-100 text-orange-800',
  flagged_for_fraud: 'bg-red-200 text-red-900',
  pending_more_info: 'bg-yellow-100 text-yellow-800',
  referred_to_human: 'bg-purple-100 text-purple-800',
};

export const RISK_COLORS = {
  low: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-red-100 text-red-800',
};

export const COMPLIANCE_COLORS = {
  PASS: 'bg-emerald-100 text-emerald-800',
  CONDITIONAL: 'bg-yellow-100 text-yellow-800',
  FAIL: 'bg-red-100 text-red-800',
};

export const SEVERITY_COLORS = {
  critical: 'bg-red-100 text-red-800',
  high: 'bg-orange-100 text-orange-800',
  medium: 'bg-yellow-100 text-yellow-800',
  low: 'bg-blue-100 text-blue-800',
};
