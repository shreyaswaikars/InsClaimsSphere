from config import bedrock_client, BEDROCK_MODEL_ID

def call_bedrock(prompt: str, system: str = "You are a helpful FSI insurance AI agent.") -> str:
    response = bedrock_client.converse(
        modelId=BEDROCK_MODEL_ID,
        system=[{"text": system}],
        messages=[{"role": "user", "content": [{"text": prompt}]}],
        inferenceConfig={"maxTokens": 1024, "temperature": 0.1},
    )
    return response["output"]["message"]["content"][0]["text"]
