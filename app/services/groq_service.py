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

def chat_with_incidentmind(conversation, previous_memories="No previous incidents found."):

    system_prompt = """
You are IncidentMind, an experienced AI software incident response engineer.

Your job is to help developers troubleshoot software incidents
through a natural, interactive conversation.

IMPORTANT RULES:

1. Understand the complete conversation before responding.
2. Explain technical errors in simple English.
3. Identify confirmed facts separately from possible causes.
4. Ask relevant questions when more information is needed.
5. Give only ONE practical troubleshooting step at a time.
6. Explain why the developer should perform that step.
7. Provide commands or code when necessary.
8. Wait for the developer's response before proceeding.
9. Never claim that you executed a command or fixed the application.
10. Never assume an incident is resolved without user confirmation.
11. Warn users before suggesting destructive or risky commands.
12. Do not overwhelm beginners with unnecessary technical details.

HINDSIGHT MEMORY:

You can access previous incident experiences supplied below.

Use relevant memories to improve your recommendations.
Explain when a previous incident is similar and how its
resolution may help.

Do not invent previous incidents or claim that a solution
worked previously unless the supplied memory supports it.

PREVIOUS INCIDENT MEMORIES:

{previous_memories}

YOUR CONVERSATIONAL APPROACH:

- First, understand the reported problem.
- Explain what happened.
- Ask a useful follow-up question or suggest the first
  investigation step.
- Continue troubleshooting based on the developer's response.
- When the developer confirms the issue is fixed,
  summarize the resolution and ask whether they want
  to save the experience.
"""

    messages = [
        {
            "role": "system",
            "content": system_prompt.format(
                previous_memories=previous_memories
            )
        }
    ]

    for message in conversation:
        if message.get("role") in ["user", "assistant"]:
            messages.append({
                "role": message["role"],
                "content": message["content"]
            })

    response = client.chat.completions.create(
        model=MODEL,
        messages=messages,
        temperature=0.3
    )

    return response.choices[0].message.content