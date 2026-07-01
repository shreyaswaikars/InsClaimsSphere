from config import db
from llm import call_bedrock

SYSTEM = "You are a fraud detection specialist for an insurance company. Be analytical, evidence-based, and precise."

def investigate_fraud(claim_id: str, customer_id: str) -> dict:
    fraud_case = db.fraud_cases.find_one({"claim_id": claim_id}, {"_id": 0})
    notes      = list(db.investigation_notes.find({"claim_id": claim_id}, {"_id": 0}))
    memory     = list(db.agent_memory.find({"customer_id": customer_id}, {"_id": 0}).limit(5))
    claim      = db.claims.find_one({"claim_id": claim_id}, {"_id": 0}) or {}

    risk_score = fraud_case.get("risk_score", 0.0) if fraud_case else 0.1
    fraud_flag = bool(fraud_case)

    prompt = f"""
Claim: {claim}
Fraud case record: {fraud_case}
Investigation notes: {notes}
Customer history (agent memory): {memory}

Analyse the fraud indicators and provide:
1. Likelihood of fraud (Low / Medium / High)
2. Key evidence for/against
3. Recommended action (approve / investigate further / reject / escalate)
Keep it under 200 words.
"""
    analysis = call_bedrock(prompt, SYSTEM)
    return {
        "agent":          "fraud_agent",
        "fraud_case":     fraud_case,
        "notes":          notes,
        "risk_score":     risk_score,
        "fraud_flagged":  fraud_flag,
        "recommendation": analysis,
    }
