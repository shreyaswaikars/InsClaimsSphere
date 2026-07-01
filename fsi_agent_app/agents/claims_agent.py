from config import db
from llm import call_bedrock

SYSTEM = "You are a claims processing agent for an insurance company. Be precise, thorough, and objective."

REQUIRED_DOCS = {
    "Health":    ["claim_form", "medical_report", "id_document"],
    "Property":  ["claim_form", "repair_estimate", "photos", "police_report"],
    "Auto":      ["claim_form", "repair_estimate", "police_report"],
    "General":   ["claim_form", "id_document"],
}

def assess_claim(claim_id: str) -> dict:
    claim  = db.claims.find_one({"claim_id": claim_id}, {"_id": 0}) or {}
    policy = db.policies.find_one({"policy_id": claim.get("policy_id")}, {"_id": 0}) or {}
    docs   = list(db.claim_documents.find({"claim_id": claim_id}, {"_id": 0}))

    submitted_types = {d["document_type"] for d in docs}
    ins_type        = claim.get("incident_type", "General")
    required        = set(REQUIRED_DOCS.get(ins_type, REQUIRED_DOCS["General"]))
    missing_docs    = list(required - submitted_types)

    prompt = f"""
Claim details: {claim}
Policy details: {policy}
Documents submitted: {[d['document_type'] for d in docs]}
Missing documents: {missing_docs}
Claim amount: {claim.get('claim_amount')}
Incident severity: {claim.get('incident_severity')}

Provide a claim assessment: completeness, any red flags, and recommended next action.
Keep it under 150 words.
"""
    assessment = call_bedrock(prompt, SYSTEM)
    return {
        "agent":       "claims_agent",
        "claim":       claim,
        "policy":      policy,
        "documents":   docs,
        "missing_docs": missing_docs,
        "assessment":  assessment,
    }
