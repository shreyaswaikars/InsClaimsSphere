from datetime import datetime, timezone
from uuid import uuid4
from config import db
from llm import call_bedrock

SYSTEM = "You are a compliance officer for an insurance company. Apply regulatory rules strictly and document findings clearly."

def check_compliance(claim: dict, customer: dict) -> dict:
    rules        = list(db.compliance_rules.find({"active": True}, {"_id": 0}))
    passed_rules = []
    failed_rules = []

    for rule in rules:
        code      = rule["rule_code"]
        threshold = rule.get("threshold")
        category  = rule["category"]
        failed    = False

        if code == "AML-001" and threshold:
            if float(claim.get("claim_amount", 0) or 0) > threshold:
                failed = True
        elif code == "FRAUD-002":
            severity = claim.get("incident_severity", "")
            police   = claim.get("police_report", 1)
            if severity == "Total Loss" and not police:
                failed = True
        elif code == "KYC-001":
            if not customer.get("education") and not customer.get("marital_status"):
                failed = True

        (failed_rules if failed else passed_rules).append({
            "rule_code":   code,
            "category":    category,
            "description": rule["description"],
            "action":      rule["action"],
            "severity":    rule["severity"],
        })

    prompt = f"""
Claim: {claim}
Customer: {customer}
Compliance rules passed ({len(passed_rules)}): {[r['rule_code'] for r in passed_rules]}
Compliance rules FAILED ({len(failed_rules)}): {[r['rule_code'] for r in failed_rules]}
Failed rule details: {failed_rules}

Write a compliance report summary including:
1. Overall compliance status (PASS / FAIL / CONDITIONAL)
2. Critical failures and their regulatory implication
3. Required actions before claim can be processed
Keep it under 150 words.
"""
    report = call_bedrock(prompt, SYSTEM)
    status = "FAIL" if any(r["severity"] in ("critical", "high") for r in failed_rules) else \
             "CONDITIONAL" if failed_rules else "PASS"

    # Write to audit_logs
    db.audit_logs.insert_one({
        "audit_id":         str(uuid4()),
        "entity":           "claim",
        "entity_id":        claim.get("claim_id"),
        "claim_id":         claim.get("claim_id"),
        "customer_id":      customer.get("customer_id"),
        "action":           "compliance_check",
        "actor":            "compliance_agent",
        "outcome":          status,
        "failed_rules":     [r["rule_code"] for r in failed_rules],
        "timestamp":        datetime.now(timezone.utc).isoformat(),
    })

    return {
        "agent":             "compliance_agent",
        "compliance_status": status,
        "passed_rules":      passed_rules,
        "failed_rules":      failed_rules,
        "compliance_report": report,
    }
