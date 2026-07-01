"""
mongo_tools.py

MongoDB-native tools used by all agents:
- Aggregation pipelines (joins, analytics, grouping)
- Atlas Vector Search (semantic similarity via Voyage AI embeddings)
- Agent memory store (vector-based recall)
- Change stream listener
"""
import voyageai
from datetime import datetime, timezone
from uuid import uuid4
from config import db, VOYAGE_API_KEY

vc = voyageai.Client(api_key=VOYAGE_API_KEY)


# ── EMBEDDINGS ────────────────────────────────────────────────────────────────

def embed(text: str) -> list[float]:
    """Generate Voyage AI embedding for a text string."""
    result = vc.embed([str(text)], model="voyage-finance-2")
    return result.embeddings[0]


# ── ATLAS VECTOR SEARCH ───────────────────────────────────────────────────────

def vector_search(query: str, collection_name: str, index_name: str = "vector_index",
                  path: str = "embedding", limit: int = 5) -> list:
    """
    Semantic search using MongoDB Atlas Vector Search.
    Requires a vector search index on the collection.
    """
    query_vector = embed(query)
    pipeline = [
        {
            "$vectorSearch": {
                "index":        index_name,
                "path":         path,
                "queryVector":  query_vector,
                "numCandidates": limit * 10,
                "limit":        limit,
            }
        },
        {
            "$project": {
                "_id":   0,
                "score": {"$meta": "vectorSearchScore"},
                # return all other fields
            }
        }
    ]
    return list(db[collection_name].aggregate(pipeline))


# ── AGGREGATION PIPELINES ─────────────────────────────────────────────────────

def get_customer_360(customer_id: str) -> dict:
    """
    Full customer view — joins customer_profiles + policies + claims
    + interactions + risk_assessments in one aggregation pipeline.
    """
    pipeline = [
        {"$match": {"customer_id": customer_id}},
        # Join policies
        {"$lookup": {
            "from":         "policies",
            "localField":   "customer_id",
            "foreignField": "customer_id",
            "as":           "policies"
        }},
        # Join claims
        {"$lookup": {
            "from":         "claims",
            "localField":   "customer_id",
            "foreignField": "customer_id",
            "as":           "claims"
        }},
        # Join interactions (last 5)
        {"$lookup": {
            "from":     "customer_interactions",
            "let":      {"cid": "$customer_id"},
            "pipeline": [
                {"$match": {"$expr": {"$eq": ["$customer_id", "$$cid"]}}},
                {"$sort":  {"created_at": -1}},
                {"$limit": 5}
            ],
            "as": "recent_interactions"
        }},
        # Join risk assessments
        {"$lookup": {
            "from":         "risk_assessments",
            "localField":   "customer_id",
            "foreignField": "customer_id",
            "as":           "risk_assessments"
        }},
        # Computed fields
        {"$addFields": {
            "total_claims":    {"$size": "$claims"},
            "active_policies": {
                "$size": {
                    "$filter": {
                        "input": "$policies",
                        "as":    "p",
                        "cond":  {"$eq": ["$$p.status", "active"]}
                    }
                }
            },
            "avg_claim_amount": {"$avg": "$claims.claim_amount"},
            "fraud_claims":     {
                "$size": {
                    "$filter": {
                        "input": "$claims",
                        "as":    "c",
                        "cond":  {"$eq": ["$$c.fraud_flag", True]}
                    }
                }
            }
        }},
        {"$project": {"_id": 0}}
    ]
    results = list(db.customer_profiles.aggregate(pipeline))
    return results[0] if results else {}


def get_claim_with_full_context(claim_id: str) -> dict:
    """
    Enriched claim — joins claim + policy + documents + fraud_case
    + risk_assessment + investigation_notes in one pipeline.
    """
    pipeline = [
        {"$match": {"claim_id": claim_id}},
        {"$lookup": {
            "from":         "policies",
            "localField":   "policy_id",
            "foreignField": "policy_id",
            "as":           "policy"
        }},
        {"$lookup": {
            "from":         "claim_documents",
            "localField":   "claim_id",
            "foreignField": "claim_id",
            "as":           "documents"
        }},
        {"$lookup": {
            "from":         "fraud_cases",
            "localField":   "claim_id",
            "foreignField": "claim_id",
            "as":           "fraud_case"
        }},
        {"$lookup": {
            "from":         "risk_assessments",
            "localField":   "claim_id",
            "foreignField": "claim_id",
            "as":           "risk_assessment"
        }},
        {"$lookup": {
            "from":         "investigation_notes",
            "localField":   "claim_id",
            "foreignField": "claim_id",
            "as":           "investigation_notes"
        }},
        {"$addFields": {
            "policy":               {"$arrayElemAt": ["$policy", 0]},
            "fraud_case":           {"$arrayElemAt": ["$fraud_case", 0]},
            "risk_assessment":      {"$arrayElemAt": ["$risk_assessment", 0]},
            "doc_count":            {"$size": "$documents"},
            "doc_types_submitted":  "$documents.document_type",
        }},
        {"$project": {"_id": 0}}
    ]
    results = list(db.claims.aggregate(pipeline))
    return results[0] if results else {}


def get_fraud_analytics(customer_id: str) -> dict:
    """
    Fraud pattern analysis for a customer across all their claims.
    Uses aggregation to count fraud cases, avg risk scores, etc.
    """
    pipeline = [
        {"$match": {"customer_id": customer_id}},
        {"$group": {
            "_id":             "$customer_id",
            "total_claims":    {"$sum": 1},
            "fraud_claims":    {"$sum": {"$cond": [{"$eq": ["$fraud_flag", True]}, 1, 0]}},
            "avg_claim_amount": {"$avg": "$claim_amount"},
            "max_claim_amount": {"$max": "$claim_amount"},
            "incident_types":  {"$addToSet": "$incident_type"},
            "severities":      {"$addToSet": "$incident_severity"},
        }},
        {"$addFields": {
            "fraud_rate": {
                "$round": [
                    {"$divide": ["$fraud_claims", {"$max": ["$total_claims", 1]}]},
                    2
                ]
            }
        }}
    ]
    results = list(db.claims.aggregate(pipeline))
    return results[0] if results else {"total_claims": 0, "fraud_claims": 0, "fraud_rate": 0}


def get_risk_leaderboard(limit: int = 10) -> list:
    """Top high-risk claims across the portfolio — for the Decision Orchestrator."""
    pipeline = [
        {"$match": {"risk_band": "high"}},
        {"$sort":  {"risk_score": -1}},
        {"$limit": limit},
        {"$lookup": {
            "from":         "claims",
            "localField":   "claim_id",
            "foreignField": "claim_id",
            "as":           "claim"
        }},
        {"$addFields": {"claim": {"$arrayElemAt": ["$claim", 0]}}},
        {"$project": {
            "_id":          0,
            "claim_id":     1,
            "customer_id":  1,
            "risk_score":   1,
            "risk_band":    1,
            "risk_factors": 1,
            "claim.claim_amount":      1,
            "claim.incident_type":     1,
            "claim.incident_severity": 1,
        }}
    ]
    return list(db.risk_assessments.aggregate(pipeline))


def get_compliance_summary() -> dict:
    """Aggregate compliance posture across all claims in the portfolio."""
    pipeline = [
        {"$match": {"action": "compliance_check"}},
        {"$group": {
            "_id":          "$outcome",
            "count":        {"$sum": 1},
            "failed_rules": {"$push": "$failed_rules"},
        }},
        {"$sort": {"count": -1}}
    ]
    results = list(db.audit_logs.aggregate(pipeline))
    return {r["_id"]: r["count"] for r in results}


# ── AGENT MEMORY (vector-based recall) ───────────────────────────────────────

def store_agent_memory(customer_id: str, claim_id: str, agent: str, content: str):
    """Store a memory with its embedding for future vector retrieval."""
    embedding = embed(content)
    db.agent_memory.insert_one({
        "memory_id":   str(uuid4()),
        "customer_id": customer_id,
        "claim_id":    claim_id,
        "agent":       agent,
        "memory_type": "interaction",
        "content":     content,
        "embedding":   embedding,
        "created_at":  datetime.now(timezone.utc).isoformat(),
    })


def recall_agent_memory(query: str, customer_id: str = None, limit: int = 3) -> list:
    """
    Recall relevant past memories using vector similarity.
    Falls back to text match if vector index not yet created.
    """
    try:
        query_vector = embed(query)
        pipeline = [
            {
                "$vectorSearch": {
                    "index":         "vector_index",
                    "path":          "embedding",
                    "queryVector":   query_vector,
                    "numCandidates": 50,
                    "limit":         limit,
                    **({"filter": {"customer_id": customer_id}} if customer_id else {}),
                }
            },
            {"$project": {"_id": 0, "content": 1, "agent": 1, "claim_id": 1,
                          "score": {"$meta": "vectorSearchScore"}}}
        ]
        return list(db.agent_memory.aggregate(pipeline))
    except Exception:
        # Fallback: simple text match if vector index not set up yet
        query_filter = {"customer_id": customer_id} if customer_id else {}
        return list(db.agent_memory.find(query_filter, {"_id": 0, "content": 1, "agent": 1, "claim_id": 1})
                    .sort("created_at", -1).limit(limit))


# ── CHANGE STREAMS (real-time trigger) ───────────────────────────────────────

def watch_new_claims(callback):
    """
    Listen for new claims inserted into MongoDB and trigger callback.
    Usage: watch_new_claims(lambda doc: orchestrate(doc['customer_id'], doc['claim_id']))
    """
    with db.claims.watch([{"$match": {"operationType": "insert"}}]) as stream:
        print("Watching for new claims...")
        for change in stream:
            doc = change["fullDocument"]
            print(f"New claim detected: {doc.get('claim_id')}")
            callback(doc)
