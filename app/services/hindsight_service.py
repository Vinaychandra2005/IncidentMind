import os
from dotenv import load_dotenv
from hindsight_client import Hindsight

load_dotenv()

base_url = os.getenv("HINDSIGHT_BASE_URL")

print("HINDSIGHT BASE URL:", repr(base_url))

client = Hindsight(
    base_url=base_url,
    api_key=os.getenv("HINDSIGHT_API_KEY"),
    timeout=60.0
)

BANK_ID = os.getenv("HINDSIGHT_BANK_ID")


def recall_incidents(error_log):

    result = client.recall(
        bank_id=BANK_ID,
        query=f"Find previous software incidents similar to this error: {error_log}"
    )

    memories = []

    for item in result.results:
        memories.append(item.text)

    return "\n".join(memories) if memories else "No similar incidents found."


def remember_incident(error_log, diagnosis, resolution, successful):

    memory = f"""
Incident:
{error_log}

AI Diagnosis:
{diagnosis}

Resolution:
{resolution}

Was the resolution successful?
{successful}
"""

    client.retain(
        bank_id=BANK_ID,
        content=memory,
        context="IncidentMind software incident history"
    )

    return "Incident successfully saved to Hindsight memory."