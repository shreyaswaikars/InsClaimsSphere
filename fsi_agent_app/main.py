import argparse
from config import db
from agents.decision_orchestrator import orchestrate

def main():
    parser = argparse.ArgumentParser(description="FSI Multi-Agent Insurance Pipeline")
    parser.add_argument("--customer_id", default=None, help="Customer ID from MongoDB")
    parser.add_argument("--claim_id",    default=None, help="Claim ID from MongoDB")
    args = parser.parse_args()

    # Pick first available if not specified
    customer_id = args.customer_id
    claim_id    = args.claim_id

    if not customer_id:
        doc = db.customer_profiles.find_one({}, {"customer_id": 1})
        customer_id = doc["customer_id"] if doc else None

    if not claim_id:
        doc = db.claims.find_one({"customer_id": customer_id}, {"claim_id": 1})
        claim_id = doc["claim_id"] if doc else None

    if not customer_id or not claim_id:
        print("No customer/claim data found in MongoDB. Upload data first.")
        return

    print(f"\nFSI Multi-Agent Pipeline")
    print(f"Customer : {customer_id}")
    print(f"Claim    : {claim_id}")
    print("-" * 40)

    result = orchestrate(customer_id, claim_id)

    print("\n========== FINAL DECISION ==========")
    print(f"Outcome        : {result['outcome'].upper()}")
    print(f"Confidence     : {result['confidence_score']:.0%}")
    print(f"Risk Band      : {result['risk_band'].upper()}")
    print(f"Fraud Flagged  : {result['fraud_flagged']}")
    print(f"Compliance     : {result['compliance_status']}")
    print(f"Human Review   : {result['requires_human_review']}")
    print(f"\nRationale:")
    print(f"  {result['rationale']}")
    print(f"\nDecision ID    : {result['decision_id']}")
    print("=" * 36)

if __name__ == "__main__":
    main()
