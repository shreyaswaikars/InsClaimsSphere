from config import db
from llm import call_bedrock

SYSTEM = "You are an insurance advisory agent. Provide personalised, empathetic, and commercially aware advice."

def generate_advisory(customer_id: str) -> dict:
    customer = db.customer_profiles.find_one({"customer_id": customer_id}, {"_id": 0}) or {}
    policy   = db.policies.find_one({"customer_id": customer_id}, {"_id": 0}) or {}
    risk     = db.risk_assessments.find_one({"customer_id": customer_id}, {"_id": 0}) or {}
    claims   = list(db.claims.find({"customer_id": customer_id}, {"_id": 0}).limit(3))

    prompt = f"""
Customer profile: {customer}
Current policy: {policy}
Risk assessment: {risk}
Recent claims: {claims}

Generate personalised insurance advisory:
1. Summary of their current coverage gaps
2. 2-3 upsell/cross-sell suggestions relevant to their profile
3. Risk reduction tips based on their claim history
Keep it professional and under 200 words.
"""
    advisory = call_bedrock(prompt, SYSTEM)

    upsell_prompt = f"""
Based on: age={customer.get('age')}, social_class={customer.get('social_class')},
house_type={customer.get('house_type')}, policy_type={policy.get('insurance_type')},
risk_band={risk.get('risk_band')}.
List 3 insurance product upsell suggestions as a JSON array of strings. Only output the JSON array.
"""
    upsell_raw = call_bedrock(upsell_prompt, SYSTEM)
    try:
        import json, re
        match = re.search(r'\[.*?\]', upsell_raw, re.DOTALL)
        upsell = json.loads(match.group()) if match else [upsell_raw]
    except Exception:
        upsell = [upsell_raw]

    return {
        "agent":             "advisory_agent",
        "advisory":          advisory,
        "upsell_suggestions": upsell,
        "risk_band":         risk.get("risk_band", "unknown"),
    }
