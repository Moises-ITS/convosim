from __future__ import annotations
import json
import re
from services.stream import complete

FILLER_WORDS_PATTERN = re.compile(
    r"\b(um+|uh+|like|you know|basically|literally|actually|kind of|sort of|i mean)\b",
    re.IGNORECASE,
)

SCORING_SYSTEM_PROMPT = """You are a ruthlessly honest professional communication coach.
You will receive a conversation transcript between a USER and an AI PERSONA.
Your job is to evaluate ONLY the USER's contributions — not the AI persona's lines.

Score the user on three dimensions (0-100 each):
1. clarity_score: How clearly did the user communicate their points?
2. confidence_score: How confident and assertive did the user sound?
3. relevance_score: How well did the user's responses address the conversation context?

Also provide:
- top_strength: One specific strength cited from the transcript (quote or paraphrase a moment).
- top_improvement: The single most impactful thing the user could fix.
- full_feedback: 3-5 sentences of honest, actionable, coach-level feedback.

Respond ONLY with a JSON object in this exact format:
{
  "clarity_score": <integer 0-100>,
  "confidence_score": <integer 0-100>,
  "relevance_score": <integer 0-100>,
  "top_strength": "<string or null>",
  "top_improvement": "<string>",
  "full_feedback": "<string>"
}

Be honest. A score of 50 means average. Do not inflate scores."""


def count_filler_words(text: str) -> int:
    return len(FILLER_WORDS_PATTERN.findall(text))


def _validate_scores(data: dict) -> dict:
    def clamp(val: object, default: int = 50) -> int:
        try:
            return max(0, min(100, int(val)))  # type: ignore[arg-type]
        except (TypeError, ValueError):
            return default

    return {
        "clarity_score": clamp(data.get("clarity_score")),
        "confidence_score": clamp(data.get("confidence_score")),
        "relevance_score": clamp(data.get("relevance_score")),
        "filler_word_count": 0,  # counted separately in the worker
        "top_strength": data.get("top_strength"),
        "top_improvement": data.get("top_improvement", ""),
        "full_feedback": data.get("full_feedback", ""),
    }


async def score_transcript(transcript: str) -> dict:
    """Call the LLM to score a conversation transcript."""
    try:
        raw = await complete(
            system=SCORING_SYSTEM_PROMPT,
            messages=[{"role": "user", "content": f"Transcript:\n\n{transcript}"}],
        )
        # Extract JSON from the response
        json_match = re.search(r"\{.*\}", raw, re.DOTALL)
        if not json_match:
            raise ValueError("No JSON found in response")
        data = json.loads(json_match.group())
        return _validate_scores(data)
    except Exception:
        # Fallback neutral scores
        return _validate_scores({
            "clarity_score": 50,
            "confidence_score": 50,
            "relevance_score": 50,
            "top_strength": None,
            "top_improvement": "Could not generate specific feedback.",
            "full_feedback": "Analysis could not be completed for this session.",
        })
