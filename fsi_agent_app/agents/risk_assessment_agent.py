from datetime import datetime, timezone
from config import db
from llm import call_bedrock

SYSTEM = "You are a risk assessment specialist for an insurance company. Provide structured, data-driven risk analysis."

def assess_risk(claim_id: str, customer_id: str) -> dict:
    risk  = db.risk_assessments.find_one({"claim_id": claim_id}, {"_id": 0}) or {}
    fraud = db.fraud_cases.find_one({"claim_id": claim_id}, {"_id": 0})
    claim = db.claims.find_one({"claim_id": claim_id}, {"_id": 0}) or {}

    risk_score = risk.get("risk_score", 0.25)
    risk_band  = risk.get("risk_band", "low")

    prompt = f"""
Risk assessment data: {risk}
Fraud case data: {fraud}
Claim data: {claim}

Generate a risk narrative covering:
1. Overall risk band ({risk_band}) justification
2. Top risk factors
3. Recommended action for the Decision Orchestrator
Keep it under 150 words.
"""
    narrative = call_bedrock(prompt, SYSTEM)

    # Update risk_assessments with narrative
    db.risk_assessments.update_one(
        {"claim_id": claim_id},
        {"$set": {"llm_narrative": narrative, "updated_at": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )

    return {
        "agent":              "risk_assessment_agent",
        "risk_score":         risk_score,
        "risk_band":          risk_band,
        "risk_factors":       risk.get("risk_factors", []),
        "recommended_action": risk.get("recommended_action", "manual_review"),
        "narrative":          narrative,
    }
