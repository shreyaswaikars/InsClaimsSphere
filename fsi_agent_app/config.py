import os
from dotenv import load_dotenv
import boto3
from pymongo import MongoClient

load_dotenv()

MONGODB_URI      = os.getenv("MONGODB_URI")
MONGODB_DB       = os.getenv("MONGODB_DB", "insurance_agent_ai")
VOYAGE_API_KEY   = os.getenv("VOYAGE_API_KEY")
BEDROCK_MODEL_ID = os.getenv("BEDROCK_MODEL_ID", "anthropic.claude-3-5-sonnet-20241022-v2:0")
AWS_REGION       = os.getenv("AWS_DEFAULT_REGION", "us-east-1")

bedrock_client = boto3.client("bedrock-runtime", region_name=AWS_REGION)
mongo_client   = MongoClient(MONGODB_URI)
db             = mongo_client[MONGODB_DB]

def test():
    print("Testing connections...")
    db.command("ping")
    print("  MongoDB OK —", db.list_collection_names())
    bedrock = boto3.client("bedrock", region_name=AWS_REGION)
    models  = bedrock.list_foundation_models(byOutputModality="TEXT")
    ids     = [m["modelId"] for m in models["modelSummaries"] if "claude" in m["modelId"]][:3]
    print("  Bedrock OK — Claude models:", ids)
    print("  Voyage AI key loaded:", bool(VOYAGE_API_KEY))

if __name__ == "__main__":
    test()
