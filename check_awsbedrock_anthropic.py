import boto3
import json

client = boto3.client("bedrock-runtime", region_name="us-east-1")

body = json.dumps({
    "anthropic_version": "bedrock-2023-05-31",
    "max_tokens": 1024,
    "messages": [
        {
            "role": "user",
            "content": "Hello"
        }
    ]
})

response = client.invoke_model(
    # ✅ USE inference profile ID (NOT base model ID)
    modelId="us.anthropic.claude-sonnet-4-6",
    body=body,
    contentType="application/json",
    accept="application/json"
)

result = json.loads(response["body"].read())
print(result["content"][0]["text"])