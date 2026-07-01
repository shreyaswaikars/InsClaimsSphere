import os
import json
import uuid
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional

import boto3
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

# -----------------------------
# Configuration
# -----------------------------

MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DB = os.getenv("MONGODB_DB", "insurance")

AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
BEDROCK_EMBED_MODEL_ID = os.getenv(
    "BEDROCK_EMBED_MODEL_ID",
    "amazon.titan-embed-text-v2:0"
)
BEDROCK_LLM_MODEL_ID = os.getenv(
    "BEDROCK_LLM_MODEL_ID",
    "anthropic.claude-3-5-sonnet-20240620-v1:0"
)

CLAIMS_VECTOR_INDEX = os.getenv("CLAIMS_VECTOR_INDEX", "claims_vector_index")


# -----------------------------
# Clients
# -----------------------------

mongo_client = MongoClient(MONGODB_URI)
db = mongo_client[MONGODB_DB]

claims_col = db["claims"]
policies_col = db["policies"]
customers_col = db["customer_profiles"]
documents_col = db["claim_documents"]
fraud_cases_col = db["fraud_cases"]
agent_memory_col = db["agent_memory"]
audit_logs_col = db["audit_logs"]
risk_assessments_col = db["risk_assessments"]

bedrock = boto3.client(
    service_name="bedrock-runtime",
    region_name=AWS_REGION
)


# -----------------------------
# Utility Functions
# -----------------------------

def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def generate_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10].upper()}"


def write_audit(
    claim_id: str,
    action: str,
    performed_by: str,
    details: Optional[Dict[str, Any]] = None
):
    audit_logs_col.insert_one({
        "_id": generate_id("AUD"),
        "claimId": claim_id,
        "action": action,
        "performedBy": performed_by,
        "details": details or {},
        "timestamp": utc_now()
    })


def write_agent_memory(
    claim_id: str,
    agent: str,
    observation: str,
    metadata: Optional[Dict[str, Any]] = None
):
    agent_memory_col.insert_one({
        "_id": generate_id("MEM"),
        "claimId": claim_id,
        "agent": agent,
        "observation": observation,
        "metadata": metadata or {},
        "timestamp": utc_now()
    })


# -----------------------------
# Bedrock Embedding
# -----------------------------

def generate_embedding(text: str) -> List[float]:
    """
    Generates vector embedding for input text using Amazon Bedrock embedding model.
    """

    payload = {
        "inputText": text
    }

    response = bedrock.invoke_model(
        modelId=BEDROCK_EMBED_MODEL_ID,
        body=json.dumps(payload),
        contentType="application/json",
        accept="application/json"
    )

    response_body = json.loads(response["body"].read())

    return response_body["embedding"]


# -----------------------------
# Bedrock LLM Reasoning
# -----------------------------

def call_claim_llm(prompt: str) -> str:
    """
    Calls Bedrock LLM to produce claim recommendation.
    Adjust payload if your enabled model uses a different request schema.
    """

    payload = {
        "anthropic_version": "bedrock-2023-05-31",
        "max_tokens": 1200,
        "temperature": 0.2,
        "messages": [
            {
                "role": "user",
                "content": prompt
            }
        ]
    }

    response = bedrock.invoke_model(
        modelId=BEDROCK_LLM_MODEL_ID,
        body=json.dumps(payload),
        contentType="application/json",
        accept="application/json"
    )

    response_body = json.loads(response["body"].read())

    return response_body["content"][0]["text"]


# -----------------------------
# Claim Text Builder
# -----------------------------

def build_claim_embedding_text(claim: Dict[str, Any]) -> str:
    """
    This text is converted into embedding.
    Keep it business-rich so semantic search becomes stronger.
    """

    customer = customers_col.find_one({"_id": claim.get("customerId")}) or {}
    policy = policies_col.find_one({"_id": claim.get("policyId")}) or {}

    docs = list(documents_col.find(
        {"claimId": claim["_id"]},
        {"_id": 0, "embedding": 0}
    ))

    document_summary = json.dumps(docs, default=str)

    return f"""
    Claim ID: {claim.get("_id")}
    Claim Type: {claim.get("claimType")}
    Claim Description: {claim.get("description")}
    Incident Date: {claim.get("incidentDate")}
    Claim Amount: {claim.get("claimAmount")}
    Status: {claim.get("status")}
    Fraud Score: {claim.get("fraudScore")}
    Final Decision: {claim.get("finalDecision")}
    Settlement Amount: {claim.get("settlementAmount")}

    Customer City: {customer.get("city")}
    Customer Risk Profile: {customer.get("riskProfile")}
    Customer Claim History Count: {customer.get("claimHistoryCount")}
    Customer Fraud Flag: {customer.get("fraudFlag")}

    Policy Type: {policy.get("policyType")}
    Policy Status: {policy.get("status")}
    Coverage Amount: {policy.get("coverageAmount")}

    Uploaded Documents:
    {document_summary}
    """


# -----------------------------
# Embedding Upsert
# -----------------------------

def upsert_claim_embedding(claim_id: str) -> List[float]:
    """
    Re-generates and updates embedding whenever claim business meaning changes.
    """

    claim = claims_col.find_one({"_id": claim_id})

    if not claim:
        raise ValueError(f"Claim not found: {claim_id}")

    embedding_text = build_claim_embedding_text(claim)
    embedding = generate_embedding(embedding_text)

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "embedding": embedding,
                "embeddingText": embedding_text,
                "embeddingUpdatedAt": utc_now()
            }
        }
    )

    write_audit(
        claim_id=claim_id,
        action="Claim Embedding Updated",
        performed_by="ClaimAgent",
        details={"embeddingModel": BEDROCK_EMBED_MODEL_ID}
    )

    return embedding


# -----------------------------
# Atlas Vector Search
# -----------------------------

def find_similar_claims(
    query_text: str,
    limit: int = 5,
    claim_type: Optional[str] = None
) -> List[Dict[str, Any]]:
    """
    Finds semantically similar claims using Atlas Vector Search.
    """

    query_embedding = generate_embedding(query_text)

    vector_stage: Dict[str, Any] = {
        "index": CLAIMS_VECTOR_INDEX,
        "path": "embedding",
        "queryVector": query_embedding,
        "numCandidates": 100,
        "limit": limit
    }

    if claim_type:
        vector_stage["filter"] = {
            "claimType": claim_type
        }

    pipeline = [
        {
            "$vectorSearch": vector_stage
        },
        {
            "$project": {
                "_id": 1,
                "customerId": 1,
                "policyId": 1,
                "claimType": 1,
                "description": 1,
                "claimAmount": 1,
                "settlementAmount": 1,
                "fraudScore": 1,
                "status": 1,
                "finalDecision": 1,
                "score": {
                    "$meta": "vectorSearchScore"
                }
            }
        }
    ]

    return list(claims_col.aggregate(pipeline))


# -----------------------------
# Fraud Pattern Search
# -----------------------------

def find_similar_fraud_cases(
    query_text: str,
    limit: int = 5
) -> List[Dict[str, Any]]:
    """
    Optional: if you create a separate vector index on fraud_cases.embedding,
    this can retrieve similar known fraud patterns.
    """

    query_embedding = generate_embedding(query_text)

    pipeline = [
        {
            "$vectorSearch": {
                "index": "fraud_cases_vector_index",
                "path": "embedding",
                "queryVector": query_embedding,
                "numCandidates": 100,
                "limit": limit
            }
        },
        {
            "$project": {
                "_id": 1,
                "fraudType": 1,
                "description": 1,
                "riskIndicators": 1,
                "resolved": 1,
                "score": {
                    "$meta": "vectorSearchScore"
                }
            }
        }
    ]

    return list(fraud_cases_col.aggregate(pipeline))


# -----------------------------
# LLM Recommendation
# -----------------------------

def generate_claim_recommendation(
    claim: Dict[str, Any],
    similar_claims: List[Dict[str, Any]],
    similar_fraud_cases: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Uses Bedrock LLM to produce claim assessment.
    """

    prompt = f"""
    You are an Insurance Claims Agent.

    Analyze the current claim using similar historical claims and fraud cases.

    Current Claim:
    {json.dumps(claim, default=str, indent=2)}

    Similar Historical Claims:
    {json.dumps(similar_claims, default=str, indent=2)}

    Similar Fraud Cases:
    {json.dumps(similar_fraud_cases, default=str, indent=2)}

    Return a strict JSON object with:
    - coverageStatus: Covered / Not Covered / Needs Review
    - fraudProbability: number between 0 and 100
    - riskLevel: Low / Medium / High
    - recommendation: Approve / Reject / Investigate
    - recommendedSettlementAmount
    - reasoning: array of concise reasons
    - requiredHumanActions: array of actions
    """

    llm_text = call_claim_llm(prompt)

    try:
        return json.loads(llm_text)
    except Exception:
        return {
            "coverageStatus": "Needs Review",
            "fraudProbability": None,
            "riskLevel": "Medium",
            "recommendation": "Investigate",
            "recommendedSettlementAmount": None,
            "reasoning": [
                "LLM response was not valid JSON",
                llm_text
            ],
            "requiredHumanActions": [
                "Manual review required"
            ]
        }


# -----------------------------
# Scenario 1: New Claim Submission
# -----------------------------

def submit_new_claim(payload: Dict[str, Any]) -> Dict[str, Any]:
    """
    Scenario:
    Customer submits a new insurance claim.
    Claim Agent creates claim, generates embedding, runs vector search,
    and stores recommendation.
    """

    claim_id = payload.get("_id") or generate_id("CLM")

    claim = {
        "_id": claim_id,
        "customerId": payload["customerId"],
        "policyId": payload["policyId"],
        "claimType": payload["claimType"],
        "description": payload["description"],
        "incidentDate": payload.get("incidentDate"),
        "claimAmount": payload.get("claimAmount"),
        "status": "Submitted",
        "fraudScore": None,
        "finalDecision": None,
        "settlementAmount": None,
        "createdAt": utc_now(),
        "updatedAt": utc_now()
    }

    claims_col.insert_one(claim)

    write_audit(
        claim_id=claim_id,
        action="Claim Submitted",
        performed_by="ClaimAgent",
        details={"claimType": claim["claimType"]}
    )

    embedding = upsert_claim_embedding(claim_id)

    embedding_text = build_claim_embedding_text(
        claims_col.find_one({"_id": claim_id})
    )

    similar_claims = find_similar_claims(
        query_text=embedding_text,
        limit=5,
        claim_type=claim["claimType"]
    )

    similar_fraud_cases = find_similar_fraud_cases(
        query_text=embedding_text,
        limit=5
    )

    recommendation = generate_claim_recommendation(
        claim=claim,
        similar_claims=similar_claims,
        similar_fraud_cases=similar_fraud_cases
    )

    fraud_probability = recommendation.get("fraudProbability")

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "claimAgentRecommendation": recommendation,
                "fraudScore": fraud_probability,
                "status": "Assessment Completed",
                "updatedAt": utc_now()
            }
        }
    )

    write_agent_memory(
        claim_id=claim_id,
        agent="ClaimAgent",
        observation="New claim assessed using Atlas Vector Search and Bedrock reasoning.",
        metadata={
            "recommendation": recommendation,
            "similarClaimCount": len(similar_claims),
            "similarFraudCaseCount": len(similar_fraud_cases)
        }
    )

    write_audit(
        claim_id=claim_id,
        action="Claim Assessment Completed",
        performed_by="ClaimAgent",
        details=recommendation
    )

    return {
        "claimId": claim_id,
        "recommendation": recommendation,
        "similarClaims": similar_claims,
        "similarFraudCases": similar_fraud_cases
    }


# -----------------------------
# Scenario 2: Claim Document Added
# -----------------------------

def add_claim_document(
    claim_id: str,
    document_payload: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Scenario:
    Customer uploads repair estimate, photo, FIR, medical bill, etc.
    Claim Agent stores document and re-generates embedding because claim context changed.
    """

    doc_id = document_payload.get("_id") or generate_id("DOC")

    document = {
        "_id": doc_id,
        "claimId": claim_id,
        "documentType": document_payload["documentType"],
        "provider": document_payload.get("provider"),
        "documentText": document_payload.get("documentText"),
        "estimatedCost": document_payload.get("estimatedCost"),
        "fileUrl": document_payload.get("fileUrl"),
        "verified": False,
        "createdAt": utc_now()
    }

    documents_col.insert_one(document)

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "status": "Documents Received",
                "updatedAt": utc_now()
            }
        }
    )

    upsert_claim_embedding(claim_id)

    write_agent_memory(
        claim_id=claim_id,
        agent="ClaimAgent",
        observation=f"New document added: {document['documentType']}. Claim embedding refreshed.",
        metadata={"documentId": doc_id}
    )

    write_audit(
        claim_id=claim_id,
        action="Claim Document Added",
        performed_by="ClaimAgent",
        details={"documentId": doc_id}
    )

    return {
        "claimId": claim_id,
        "documentId": doc_id,
        "status": "Document added and embedding refreshed"
    }


# -----------------------------
# Scenario 3: Re-assess Claim
# -----------------------------

def reassess_claim(claim_id: str) -> Dict[str, Any]:
    """
    Scenario:
    Claim details changed, new document received, or investigator requested re-evaluation.
    """

    claim = claims_col.find_one({"_id": claim_id})

    if not claim:
        raise ValueError(f"Claim not found: {claim_id}")

    upsert_claim_embedding(claim_id)

    updated_claim = claims_col.find_one({"_id": claim_id})
    embedding_text = build_claim_embedding_text(updated_claim)

    similar_claims = find_similar_claims(
        query_text=embedding_text,
        limit=5,
        claim_type=updated_claim.get("claimType")
    )

    similar_fraud_cases = find_similar_fraud_cases(
        query_text=embedding_text,
        limit=5
    )

    recommendation = generate_claim_recommendation(
        claim=updated_claim,
        similar_claims=similar_claims,
        similar_fraud_cases=similar_fraud_cases
    )

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "claimAgentRecommendation": recommendation,
                "fraudScore": recommendation.get("fraudProbability"),
                "status": "Reassessment Completed",
                "updatedAt": utc_now()
            }
        }
    )

    write_agent_memory(
        claim_id=claim_id,
        agent="ClaimAgent",
        observation="Claim reassessed after updated context.",
        metadata={"recommendation": recommendation}
    )

    write_audit(
        claim_id=claim_id,
        action="Claim Reassessed",
        performed_by="ClaimAgent",
        details=recommendation
    )

    return {
        "claimId": claim_id,
        "recommendation": recommendation,
        "similarClaims": similar_claims,
        "similarFraudCases": similar_fraud_cases
    }


# -----------------------------
# Scenario 4: Approve Claim
# -----------------------------

def approve_claim(
    claim_id: str,
    settlement_amount: float,
    approved_by: str = "ClaimAgent"
) -> Dict[str, Any]:
    """
    Scenario:
    Claim Agent or human adjuster approves the claim.
    Final outcome becomes part of future vector search knowledge.
    """

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "status": "Approved",
                "finalDecision": "Approved",
                "settlementAmount": settlement_amount,
                "approvedBy": approved_by,
                "decisionAt": utc_now(),
                "updatedAt": utc_now()
            }
        }
    )

    upsert_claim_embedding(claim_id)

    write_agent_memory(
        claim_id=claim_id,
        agent="ClaimAgent",
        observation="Claim approved and final outcome embedded for future semantic search.",
        metadata={"settlementAmount": settlement_amount}
    )

    write_audit(
        claim_id=claim_id,
        action="Claim Approved",
        performed_by=approved_by,
        details={"settlementAmount": settlement_amount}
    )

    return {
        "claimId": claim_id,
        "status": "Approved",
        "settlementAmount": settlement_amount
    }


# -----------------------------
# Scenario 5: Reject Claim
# -----------------------------

def reject_claim(
    claim_id: str,
    rejection_reason: str,
    rejected_by: str = "ClaimAgent"
) -> Dict[str, Any]:
    """
    Scenario:
    Claim is rejected due to policy exclusion, invalid documents, or fraud risk.
    Rejection reason is embedded for future similarity search.
    """

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "status": "Rejected",
                "finalDecision": "Rejected",
                "rejectionReason": rejection_reason,
                "rejectedBy": rejected_by,
                "decisionAt": utc_now(),
                "updatedAt": utc_now()
            }
        }
    )

    upsert_claim_embedding(claim_id)

    write_agent_memory(
        claim_id=claim_id,
        agent="ClaimAgent",
        observation="Claim rejected and rejection context embedded.",
        metadata={"rejectionReason": rejection_reason}
    )

    write_audit(
        claim_id=claim_id,
        action="Claim Rejected",
        performed_by=rejected_by,
        details={"rejectionReason": rejection_reason}
    )

    return {
        "claimId": claim_id,
        "status": "Rejected",
        "reason": rejection_reason
    }


# -----------------------------
# Scenario 6: Send Claim for Investigation
# -----------------------------

def send_for_investigation(
    claim_id: str,
    reason: str,
    assigned_to: Optional[str] = None
) -> Dict[str, Any]:
    """
    Scenario:
    Fraud probability is high or documents are inconsistent.
    Claim goes to human-in-the-loop investigation.
    """

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "status": "Under Investigation",
                "investigationReason": reason,
                "assignedInvestigator": assigned_to,
                "updatedAt": utc_now()
            }
        }
    )

    upsert_claim_embedding(claim_id)

    write_agent_memory(
        claim_id=claim_id,
        agent="ClaimAgent",
        observation="Claim moved to investigation.",
        metadata={
            "reason": reason,
            "assignedTo": assigned_to
        }
    )

    write_audit(
        claim_id=claim_id,
        action="Claim Sent for Investigation",
        performed_by="ClaimAgent",
        details={
            "reason": reason,
            "assignedTo": assigned_to
        }
    )

    return {
        "claimId": claim_id,
        "status": "Under Investigation",
        "reason": reason,
        "assignedTo": assigned_to
    }


# -----------------------------
# Scenario 7: Fraud Confirmed
# -----------------------------

def mark_fraud_confirmed(
    claim_id: str,
    fraud_type: str,
    indicators: List[str],
    confirmed_by: str = "FraudAgent"
) -> Dict[str, Any]:
    """
    Scenario:
    Investigation confirms fraud.
    Claim gets embedded again so future claims can match this fraud pattern.
    """

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "status": "Fraud Confirmed",
                "finalDecision": "Rejected",
                "fraudConfirmed": True,
                "fraudType": fraud_type,
                "fraudIndicators": indicators,
                "confirmedBy": confirmed_by,
                "decisionAt": utc_now(),
                "updatedAt": utc_now()
            }
        }
    )

    upsert_claim_embedding(claim_id)

    fraud_case_id = generate_id("FRD")

    fraud_text = f"""
    Fraud Type: {fraud_type}
    Claim ID: {claim_id}
    Indicators: {indicators}
    """

    fraud_embedding = generate_embedding(fraud_text)

    fraud_cases_col.insert_one({
        "_id": fraud_case_id,
        "claimId": claim_id,
        "fraudType": fraud_type,
        "description": fraud_text,
        "riskIndicators": indicators,
        "resolved": True,
        "embedding": fraud_embedding,
        "createdAt": utc_now()
    })

    write_agent_memory(
        claim_id=claim_id,
        agent="FraudAgent",
        observation="Fraud confirmed and added to fraud knowledge base.",
        metadata={
            "fraudCaseId": fraud_case_id,
            "fraudType": fraud_type
        }
    )

    write_audit(
        claim_id=claim_id,
        action="Fraud Confirmed",
        performed_by=confirmed_by,
        details={
            "fraudType": fraud_type,
            "indicators": indicators,
            "fraudCaseId": fraud_case_id
        }
    )

    return {
        "claimId": claim_id,
        "status": "Fraud Confirmed",
        "fraudCaseId": fraud_case_id
    }


# -----------------------------
# Scenario 8: Fraud Cleared
# -----------------------------

def mark_fraud_cleared(
    claim_id: str,
    notes: str,
    cleared_by: str = "FraudAgent"
) -> Dict[str, Any]:
    """
    Scenario:
    Claim was investigated but fraud was not confirmed.
    This is also valuable knowledge for future false-positive reduction.
    """

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "status": "Fraud Cleared",
                "fraudConfirmed": False,
                "fraudClearanceNotes": notes,
                "clearedBy": cleared_by,
                "updatedAt": utc_now()
            }
        }
    )

    upsert_claim_embedding(claim_id)

    write_agent_memory(
        claim_id=claim_id,
        agent="FraudAgent",
        observation="Fraud cleared after investigation.",
        metadata={"notes": notes}
    )

    write_audit(
        claim_id=claim_id,
        action="Fraud Cleared",
        performed_by=cleared_by,
        details={"notes": notes}
    )

    return {
        "claimId": claim_id,
        "status": "Fraud Cleared"
    }


# -----------------------------
# Scenario 9: Reopen Claim / Appeal
# -----------------------------

def reopen_claim(
    claim_id: str,
    reason: str,
    reopened_by: str = "CustomerServiceAgent"
) -> Dict[str, Any]:
    """
    Scenario:
    Customer appeals rejection or submits additional evidence.
    """

    claims_col.update_one(
        {"_id": claim_id},
        {
            "$set": {
                "status": "Reopened",
                "reopenReason": reason,
                "reopenedBy": reopened_by,
                "updatedAt": utc_now()
            }
        }
    )

    upsert_claim_embedding(claim_id)

    write_agent_memory(
        claim_id=claim_id,
        agent="ClaimAgent",
        observation="Claim reopened for additional review.",
        metadata={"reason": reason}
    )

    write_audit(
        claim_id=claim_id,
        action="Claim Reopened",
        performed_by=reopened_by,
        details={"reason": reason}
    )

    return {
        "claimId": claim_id,
        "status": "Reopened",
        "reason": reason
    }


# -----------------------------
# Batch Utility: Embed Missing Claims
# -----------------------------

def backfill_missing_claim_embeddings(batch_size: int = 50) -> Dict[str, Any]:
    """
    Scenario:
    Existing claims were loaded without embeddings.
    This job generates missing embeddings.
    """

    claims = list(claims_col.find(
        {"embedding": {"$exists": False}},
        {"_id": 1}
    ).limit(batch_size))

    processed = []

    for claim in claims:
        claim_id = claim["_id"]
        upsert_claim_embedding(claim_id)
        processed.append(claim_id)

    return {
        "processedCount": len(processed),
        "claimIds": processed
    }


# -----------------------------
# Simple Demo Runner
# -----------------------------

if __name__ == "__main__":
    demo_claim = {
        "customerId": "CUST001",
        "policyId": "POL001",
        "claimType": "Motor Flood Damage",
        "description": "Vehicle engine damaged after being submerged during flash flooding.",
        "incidentDate": "2026-07-01",
        "claimAmount": 9200
    }

    result = submit_new_claim(demo_claim)

    print(json.dumps(result, indent=2, default=str))