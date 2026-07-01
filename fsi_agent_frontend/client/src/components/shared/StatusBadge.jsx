import { cn, OUTCOME_COLORS, RISK_COLORS, COMPLIANCE_COLORS, SEVERITY_COLORS } from '../../lib/utils';

export function OutcomeBadge({ outcome }) {
  if (!outcome) return null;
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize', OUTCOME_COLORS[outcome] || 'bg-gray-100 text-gray-700')}>
      {outcome.replace(/_/g, ' ')}
    </span>
  );
}

export function RiskBadge({ band }) {
  if (!band) return null;
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize', RISK_COLORS[band] || 'bg-gray-100 text-gray-700')}>
      {band} risk
    </span>
  );
}

export function ComplianceBadge({ status }) {
  if (!status) return null;
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium', COMPLIANCE_COLORS[status] || 'bg-gray-100 text-gray-700')}>
      {status}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  if (!severity) return null;
  return (
    <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize', SEVERITY_COLORS[severity] || 'bg-gray-100 text-gray-700')}>
      {severity}
    </span>
  );
}

export function FraudBadge({ flagged }) {
  if (!flagged) return null;
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
      Fraud Flag
    </span>
  );
}
