from datetime import datetime, timezone
from uuid import uuid4
from config import db
from llm import call_bedrock
from mongo_tools import (
    get_customer_360,
    get_claim_with_full_context,
    get_fraud_analytics,
    get_risk_leaderboard,
    recall_agent_memory,
    store_agent_memory,
)
from agents.customer_service_agent import handle_customer
from agents.claims_agent            import assess_claim
from agents.fraud_agent             import investigate_fraud
from agents.risk_assessment_agent   import assess_risk
from agents.advisory_agent          import generate_advisory
from agents.compliance_agent        import check_compliance

SYSTEM = """You are the Decision Orchestrator for an FSI insurance AI system.
You receive enriched MongoDB data and specialist agent outputs to make a final justified claim decision."""

AGENTS = ["customer_service_agent", "fraud_agent", "claims_agent",
          "advisory_agent", "risk_assessment_agent", "compliance_agent", "decision_orchestrator"]


def orchestrate(customer_id: str, claim_id: str) -> dict:
    session_id = str(uuid4())
    ts         = datetime.now(timezone.utc).isoformat()
    handoffs   = []

    # ── STEP 1: Pull enriched data from MongoDB (aggregation pipelines) ───────
    print("  [MongoDB] Loading customer 360 view...")
    customer_360 = get_customer_360(customer_id)

    print("  [MongoDB] Loading full claim context...")
    claim_context = get_claim_with_full_context(claim_id)

    print("  [MongoDB] Running fraud analytics pipeline...")
    fraud_analytics = get_fraud_analytics(customer_id)

    print("  [MongoDB] Recalling agent memory (vector search)...")
    past_memory = recall_agent_memory(
        query=f"customer {customer_id} claim history fraud risk",
        customer_id=customer_id,
        limit=3
    )

    # ── STEP 2: Run each specialist agent ─────────────────────────────────────
    print("  [1/6] Customer Service Agent...")
    cs = handle_customer(customer_id)
    handoffs.append(("customer_service_agent", "claims_agent", "initial_intake"))

    print("  [2/6] Claims Agent...")
    cl = assess_claim(claim_id)
    handoffs.append(("claims_agent", "fraud_agent", "claim_assessed"))

    print("  [3/6] Fraud Agent...")
    fr = investigate_fraud(claim_id, customer_id)
    handoffs.append(("fraud_agent", "risk_assessment_agent",
                     "fraud_indicators_detected" if fr["fraud_flagged"] else "no_fraud_detected"))

    print("  [4/6] Risk Assessment Agent...")
    ri = assess_risk(claim_id, customer_id)
    handoffs.append(("risk_assessment_agent", "advisory_agent", "risk_assessed"))

    print("  [5/6] Advisory Agent...")
    ad = generate_advisory(customer_id)
    handoffs.append(("advisory_agent", "compliance_agent", "advisory_generated"))

    print("  [6/6] Compliance Agent...")
    co = check_compliance(cl["claim"], cs["customer"])
    handoffs.append(("compliance_agent", "decision_orchestrator", "compliance_checked"))

    # ── STEP 3: Final LLM decision with full MongoDB context ──────────────────
    prompt = f"""
=== MONGODB ENRICHED CONTEXT ===
Customer 360 (aggregated from MongoDB):
  - Total claims       : {customer_360.get('total_claims', 0)}
  - Active policies    : {customer_360.get('active_policies', 0)}
  - Avg claim amount   : ${customer_360.get('avg_claim_amount', 0):,.0f}
  - Fraud claims       : {customer_360.get('fraud_claims', 0)}

Fraud Analytics (aggregation pipeline):
  - Fraud rate         : {fraud_analytics.get('fraud_rate', 0):.0%}
  - Max claim amount   : ${fraud_analytics.get('max_claim_amount', 0):,.0f}
  - Incident types     : {fraud_analytics.get('incident_types', [])}

Claim Full Context (joined from 5 collections):
  - Claim amount       : ${claim_context.get('claim_amount', 0):,}
  - Incident type      : {claim_context.get('incident_type')}
  - Severity           : {claim_context.get('incident_severity')}
  - Documents submitted: {claim_context.get('doc_types_submitted', [])}
  - Fraud case exists  : {bool(claim_context.get('fraud_case'))}

Past Agent Memory (vector search recall):
{chr(10).join([f"  - [{m.get('agent')}]: {m.get('content')}" for m in past_memory]) or "  None"}

=== AGENT OUTPUTS ===
Customer Service : {cs['llm_summary']}
Claims Assessment: {cl['assessment']}  |  Missing docs: {cl['missing_docs']}
Fraud Analysis   : {fr['recommendation']}  |  Score: {fr['risk_score']}
Risk Narrative   : {ri['narrative']}  |  Band: {ri['risk_band']}
Compliance Status: {co['compliance_status']}  |  Failed: {[r['rule_code'] for r in co['failed_rules']]}
Advisory         : {ad['advisory'][:200]}

Based on ALL MongoDB data and agent inputs, make a final decision.
Respond as JSON only:
{{"outcome": "approved|rejected|escalated|flagged_for_fraud|pending_more_info|referred_to_human",
  "confidence_score": 0.0,
  "rationale": "2-3 sentence explanation",
  "requires_human_review": true}}
"""
    raw = call_bedrock(prompt, SYSTEM)
    try:
        import json, re
        match  = re.search(r'\{.*?\}', raw, re.DOTALL)
        parsed = json.loads(match.group()) if match else {}
    except Exception:
        parsed = {}

    decision = {
        "decision_id":          str(uuid4()),
        "session_id":           session_id,
        "claim_id":             claim_id,
        "customer_id":          customer_id,
        "outcome":              parsed.get("outcome", "referred_to_human"),
        "confidence_score":     parsed.get("confidence_score", 0.5),
        "rationale":            parsed.get("rationale", raw),
        "requires_human_review": parsed.get("requires_human_review", True),
        "fraud_flagged":        fr["fraud_flagged"],
        "risk_band":            ri["risk_band"],
        "risk_score":           ri["risk_score"],
        "compliance_status":    co["compliance_status"],
        "mongo_context": {
            "total_claims":    customer_360.get("total_claims"),
            "fraud_rate":      fraud_analytics.get("fraud_rate"),
            "active_policies": customer_360.get("active_policies"),
        },
        "agents_consulted": AGENTS,
        "created_at":       ts,
    }

    # ── STEP 4: Persist everything back to MongoDB ────────────────────────────
    db.decision_log.insert_one({**decision, "_id": decision["decision_id"]})

    # Store decision as agent memory (with embedding for future vector recall)
    store_agent_memory(
        customer_id=customer_id,
        claim_id=claim_id,
        agent="decision_orchestrator",
        content=(
            f"Decision '{decision['outcome']}' for claim {claim_id}. "
            f"Risk: {ri['risk_band']} ({ri['risk_score']}). "
            f"Fraud: {fr['fraud_flagged']}. Compliance: {co['compliance_status']}. "
            f"Rationale: {decision['rationale']}"
        )
    )

    for from_a, to_a, reason in handoffs:
        db.agent_handoffs.insert_one({
            "handoff_id":  str(uuid4()),
            "session_id":  session_id,
            "claim_id":    claim_id,
            "customer_id": customer_id,
            "from_agent":  from_a,
            "to_agent":    to_a,
            "reason":      reason,
            "timestamp":   ts,
        })

    db.agent_sessions.insert_one({
        "session_id":      session_id,
        "customer_id":     customer_id,
        "claim_id":        claim_id,
        "initiated_by":    "customer_service_agent",
        "agents_involved": AGENTS,
        "status":          "completed",
        "outcome":         decision["outcome"],
        "mongo_pipeline_used": True,
        "started_at":      ts,
        "ended_at":        datetime.now(timezone.utc).isoformat(),
    })

    return decision
