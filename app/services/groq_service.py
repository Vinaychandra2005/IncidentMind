import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

MODEL = "openai/gpt-oss-120b"


def analyse_incident(error_log, previous_memories="No previous incidents found."):

    prompt = f"""
You are IncidentMind, an expert AI incident response engineer.

Analyse the following software incident.

CURRENT ERROR:
{error_log}

PREVIOUS INCIDENT MEMORIES:
{previous_memories}

Provide your response using these sections:

1. Incident Summary
2. Possible Root Cause
3. Severity (Low, Medium, High, Critical)
4. Recommended Solution
5. Prevention Steps
6. How Previous Incidents Helped

Be technically accurate. Do not claim that a suggested fix is guaranteed.
If information is insufficient, clearly mention what needs investigation.
"""

    response = client.chat.completions.create(
        model=MODEL,
        messages=[
            {
                "role": "system",
                "content": "You are a professional DevOps incident response assistant."
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.3
    )

    return response.choices[0].message.content