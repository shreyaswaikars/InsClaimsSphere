import * as Accordion from '@radix-ui/react-accordion';
import { CheckCircle, ChevronDown, Bot, User, AlertTriangle, TrendingUp, BookOpen } from 'lucide-react';
import { cn } from '../../lib/utils';

const AGENT_META = {
  customer_service_agent: { label: 'Customer Service', icon: User, color: 'blue' },
  claims_agent:           { label: 'Claims Assessment', icon: FileCheck, color: 'indigo' },
  fraud_agent:            { label: 'Fraud Investigation', icon: AlertTriangle, color: 'red' },
  risk_assessment_agent:  { label: 'Risk Assessment', icon: TrendingUp, color: 'orange' },
  advisory_agent:         { label: 'Advisory', icon: BookOpen, color: 'purple' },
  compliance_agent:       { label: 'Compliance Check', icon: Scale, color: 'teal' },
  decision_orchestrator:  { label: 'Final Decision', icon: Bot, color: 'green' },
};

function FileCheck(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <polyline points="9 15 11 17 15 13"/>
    </svg>
  );
}

function Scale(props) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="3" x2="12" y2="21"/><path d="M5 10H19"/><path d="M3 6l9-3 9 3"/><path d="M3 18l4-8 4 8"/><path d="M13 18l4-8 4 8"/>
    </svg>
  );
}

const iconColor = {
  blue: 'text-blue-600 bg-blue-50',
  indigo: 'text-indigo-600 bg-indigo-50',
  red: 'text-red-600 bg-red-50',
  orange: 'text-orange-600 bg-orange-50',
  purple: 'text-purple-600 bg-purple-50',
  teal: 'text-teal-600 bg-teal-50',
  green: 'text-emerald-600 bg-emerald-50',
};

export function AgentTrace({ handoffs, decision }) {
  const agents = Object.keys(AGENT_META).filter(a => a !== 'decision_orchestrator');
  const consulted = decision?.agents_consulted || [];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-800">Agent Reasoning Trace</h3>
        <p className="text-xs text-slate-400 mt-0.5">{consulted.length} agents consulted</p>
      </div>
      <Accordion.Root type="multiple" className="divide-y divide-slate-100">
        {agents.map((agent, idx) => {
          const meta = AGENT_META[agent];
          const Icon = meta.icon;
          const isConsulted = consulted.includes(agent);
          const handoff = handoffs?.find(h => h.from_agent === agent);

          return (
            <Accordion.Item key={agent} value={agent}>
              <Accordion.Header>
                <Accordion.Trigger className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors group">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="relative">
                      <div className={cn('p-1.5 rounded-lg', iconColor[meta.color])}>
                        <Icon size={14} />
                      </div>
                      {isConsulted && (
                        <CheckCircle size={12} className="absolute -top-1 -right-1 text-emerald-500 fill-white" />
                      )}
                    </div>
                    <div className="text-left min-w-0">
                      <p className="text-sm font-medium text-slate-800">{meta.label}</p>
                      {handoff && (
                        <p className="text-xs text-slate-400 truncate">→ {handoff.to_agent?.replace(/_/g, ' ')} · {handoff.reason}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isConsulted ? (
                      <span className="text-xs text-emerald-600 font-medium">Done</span>
                    ) : (
                      <span className="text-xs text-slate-400">Pending</span>
                    )}
                    <ChevronDown size={14} className="text-slate-400 group-data-[state=open]:rotate-180 transition-transform" />
                  </div>
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className="px-5 pb-4 pt-1">
                <AgentDetail agent={agent} decision={decision} handoffs={handoffs} />
              </Accordion.Content>
            </Accordion.Item>
          );
        })}

        {/* Final Decision */}
        <Accordion.Item value="decision_orchestrator">
          <Accordion.Header>
            <Accordion.Trigger className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors group">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={cn('p-1.5 rounded-lg', iconColor.green)}>
                  <Bot size={14} />
                </div>
                <p className="text-sm font-semibold text-slate-800">Final Decision</p>
              </div>
              <div className="flex items-center gap-2">
                {decision ? (
                  <span className="text-xs text-emerald-600 font-medium">Completed</span>
                ) : (
                  <span className="text-xs text-slate-400">Awaiting</span>
                )}
                <ChevronDown size={14} className="text-slate-400 group-data-[state=open]:rotate-180 transition-transform" />
              </div>
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Content className="px-5 pb-4 pt-1">
            {decision ? (
              <div className="space-y-2 text-sm">
                <div className="bg-slate-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500 mb-1">Rationale</p>
                  <p className="text-slate-700 leading-relaxed">{decision.rationale}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-50 rounded-lg p-2">
                    <p className="text-xs text-slate-500">Confidence</p>
                    <p className="font-semibold text-slate-800">{((decision.confidence_score || 0) * 100).toFixed(0)}%</p>
                  </div>
                  <div className="bg-slate-50 rounded-lg p-2">
                    <p className="text-xs text-slate-500">Human Review</p>
                    <p className="font-semibold text-slate-800">{decision.requires_human_review ? 'Required' : 'Not required'}</p>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">No decision yet. Process the claim to run agents.</p>
            )}
          </Accordion.Content>
        </Accordion.Item>
      </Accordion.Root>
    </div>
  );
}

function AgentDetail({ agent, decision, handoffs }) {
  const handoff = handoffs?.find(h => h.from_agent === agent);

  if (agent === 'fraud_agent' && decision) {
    return (
      <div className="space-y-2 text-sm">
        <Row label="Fraud Flagged" value={decision.fraud_flagged ? '⚠️ Yes' : '✅ No'} />
        <Row label="Risk Score" value={decision.risk_score != null ? `${(decision.risk_score * 100).toFixed(0)}%` : '—'} />
        {handoff && <Row label="Handoff Reason" value={handoff.reason} />}
      </div>
    );
  }

  if (agent === 'risk_assessment_agent' && decision) {
    return (
      <div className="space-y-2 text-sm">
        <Row label="Risk Band" value={decision.risk_band} />
        <Row label="Risk Score" value={decision.risk_score != null ? `${(decision.risk_score * 100).toFixed(0)}%` : '—'} />
        {handoff && <Row label="Handoff Reason" value={handoff.reason} />}
      </div>
    );
  }

  if (agent === 'compliance_agent' && decision) {
    return (
      <div className="space-y-2 text-sm">
        <Row label="Compliance Status" value={decision.compliance_status} />
        {handoff && <Row label="Handoff Reason" value={handoff.reason} />}
      </div>
    );
  }

  if (handoff) {
    return (
      <div className="text-sm">
        <Row label="Reason for handoff" value={handoff.reason} />
        <Row label="Next agent" value={handoff.to_agent?.replace(/_/g, ' ')} />
      </div>
    );
  }

  return <p className="text-xs text-slate-400">Run orchestration to see agent output.</p>;
}

function Row({ label, value }) {
  return (
    <div className="flex items-start gap-2">
      <span className="text-xs text-slate-500 w-32 shrink-0">{label}</span>
      <span className="text-xs text-slate-800 font-medium">{value ?? '—'}</span>
    </div>
  );
}
