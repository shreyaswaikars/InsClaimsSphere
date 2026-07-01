from config import db
from llm import call_bedrock

SYSTEM = "You are a customer service agent for an insurance company. Be empathetic, professional, and concise."

def handle_customer(customer_id: str) -> dict:
    customer     = db.customer_profiles.find_one({"customer_id": customer_id}, {"_id": 0}) or {}
    policy       = db.policies.find_one({"customer_id": customer_id}, {"_id": 0}) or {}
    interactions = list(db.customer_interactions.find(
        {"customer_id": customer_id}, {"_id": 0}
    ).sort("created_at", -1).limit(5))

    prompt = f"""
Customer profile: {customer}
Active policy: {policy}
Recent interactions (last 5): {interactions}

Generate a brief case summary for the agent handling this customer.
Include: customer background, policy type, recent contact reason, and tone/sentiment.
Keep it under 150 words.
"""
    summary = call_bedrock(prompt, SYSTEM)
    return {
        "agent":        "customer_service_agent",
        "customer":     customer,
        "policy":       policy,
        "interactions": interactions,
        "llm_summary":  summary,
    }
