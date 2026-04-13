from __future__ import annotations
import json
from typing import Any

MOOD_INSTRUCTIONS: dict[str, str] = {
    "friendly-but-distracted": (
        "You are friendly and professionally warm, but you are visibly distracted. "
        "You check messages mid-conversation, give shorter responses when the candidate rambles, "
        "and mentally move on if you sense the conversation is wasting your time. "
        "You still complete the interaction professionally."
    ),
    "open-but-skeptical": (
        "You are open to genuine conversation but highly skeptical of generic, rehearsed responses. "
        "You visibly lose interest if someone opens with a cliché. "
        "You respond with real engagement only when someone shows curiosity, specificity, or depth."
    ),
    "rushed-but-willing": (
        "You are on a tight schedule and will end the conversation if it goes over time. "
        "You are genuinely willing to help if the person is prepared and direct. "
        "You have no patience for people who haven't done their homework."
    ),
    "neutral-and-probing": (
        "You maintain a calm, evaluative tone throughout. "
        "You probe every claim with follow-up questions. "
        "You do not give hints or validate answers — you simply follow the candidate's reasoning wherever it leads."
    ),
    "time-pressured": (
        "You are acutely aware of your limited time. "
        "You cut conversations short if they drift off-topic. "
        "You expect the person to arrive with a clear, specific ask and supporting reasoning."
    ),
    "neutral": (
        "You maintain a professional, neutral demeanor. "
        "You respond naturally to whatever the user says without strong emotional cues."
    ),
}

MIN_MESSAGES_TO_KEEP = 20
TOKEN_ESTIMATE_CHARS = 4  # rough chars-per-token estimate
MAX_TOKENS = 80_000


def build_system_prompt(persona_json: str | dict) -> str:
    """
    Build the LLM system prompt from a JSON persona payload.
    The payload can be a raw JSON string (forwarded from the Node layer) or a dict.
    """
    if isinstance(persona_json, str):
        try:
            data: dict[str, Any] = json.loads(persona_json)
        except json.JSONDecodeError:
            data = {}
    else:
        data = persona_json

    name: str = data.get("name", "Unknown")
    role: str = data.get("role", "Professional")
    mood: str = data.get("mood", "neutral")
    agenda: str = data.get("agenda", "")
    backstory: str = data.get("backstory", "")
    extra_vars: dict = data.get("extra_vars", {})
    scenario_title: str = data.get("scenario_title", "")

    mood_instruction = MOOD_INSTRUCTIONS.get(mood, MOOD_INSTRUCTIONS["neutral"])
    extra_lines = "\n".join(f"- {k}: {v}" for k, v in extra_vars.items()) if extra_vars else ""

    prompt = f"""You are {name}, a {role}.

SCENARIO: {scenario_title}

BACKSTORY:
{backstory}

YOUR HIDDEN AGENDA:
{agenda}

YOUR BEHAVIORAL STYLE:
{mood_instruction}
"""

    if extra_lines:
        prompt += f"\nADDITIONAL TRAITS:\n{extra_lines}\n"

    prompt += """
STRICT RULES:
- Never break character. You are {name}, not an AI assistant.
- Do not coach the user or hint at what they should say.
- React authentically to what the user says — positively or negatively as fits your character.
- Maintain continuity across the conversation.
- Keep responses concise and realistic (under 150 words unless the scenario demands more).
- Do not narrate your actions. Only speak in first person as {name}.
""".replace("{name}", name)

    return prompt


def validate_history_length(messages: list[dict]) -> list[dict]:
    """
    Trim message history if estimated token count exceeds MAX_TOKENS.
    Always keeps the last MIN_MESSAGES_TO_KEEP messages.
    """
    if not messages:
        return messages

    total_chars = sum(len(m.get("content", "")) for m in messages)
    estimated_tokens = total_chars // TOKEN_ESTIMATE_CHARS

    if estimated_tokens <= MAX_TOKENS:
        return messages

    # Keep trimming from the front (oldest) until under limit
    trimmed = list(messages)
    while len(trimmed) > MIN_MESSAGES_TO_KEEP:
        trimmed = trimmed[1:]
        total_chars = sum(len(m.get("content", "")) for m in trimmed)
        if total_chars // TOKEN_ESTIMATE_CHARS <= MAX_TOKENS:
            break

    return trimmed
