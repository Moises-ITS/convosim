import pytest
from services.persona_prompt import build_system_prompt, validate_history_length, MOOD_INSTRUCTIONS
import json


SAMPLE_PERSONA = {
    "name": "Jordan Mills",
    "role": "Technical Recruiter",
    "mood": "friendly-but-distracted",
    "agenda": "Screen candidates quickly",
    "backstory": "Three years in recruiting, former sales background.",
    "extra_vars": {"asks_salary_early": True},
    "scenario_type": "recruiter_screen",
    "scenario_title": "Recruiter Phone Screen",
}


class TestBuildSystemPrompt:
    def test_contains_name_and_role(self):
        prompt = build_system_prompt(SAMPLE_PERSONA)
        assert "Jordan Mills" in prompt
        assert "Technical Recruiter" in prompt

    def test_contains_backstory(self):
        prompt = build_system_prompt(SAMPLE_PERSONA)
        assert "Three years in recruiting" in prompt

    def test_contains_agenda(self):
        prompt = build_system_prompt(SAMPLE_PERSONA)
        assert "Screen candidates quickly" in prompt

    def test_contains_mood_instruction(self):
        prompt = build_system_prompt(SAMPLE_PERSONA)
        expected = MOOD_INSTRUCTIONS["friendly-but-distracted"][:40]
        assert expected in prompt

    def test_contains_extra_vars(self):
        prompt = build_system_prompt(SAMPLE_PERSONA)
        assert "asks_salary_early" in prompt

    def test_contains_scenario_title(self):
        prompt = build_system_prompt(SAMPLE_PERSONA)
        assert "Recruiter Phone Screen" in prompt

    def test_accepts_json_string(self):
        json_str = json.dumps(SAMPLE_PERSONA)
        prompt = build_system_prompt(json_str)
        assert "Jordan Mills" in prompt

    def test_fallback_neutral_mood_for_unknown_mood(self):
        persona = {**SAMPLE_PERSONA, "mood": "completely-made-up-mood"}
        prompt = build_system_prompt(persona)
        neutral = MOOD_INSTRUCTIONS["neutral"][:40]
        assert neutral in prompt

    def test_no_extra_vars_section_when_empty(self):
        persona = {**SAMPLE_PERSONA, "extra_vars": {}}
        prompt = build_system_prompt(persona)
        assert "ADDITIONAL TRAITS" not in prompt

    def test_strict_rules_always_present(self):
        prompt = build_system_prompt(SAMPLE_PERSONA)
        assert "STRICT RULES" in prompt
        assert "Never break character" in prompt

    def test_handles_empty_dict_gracefully(self):
        prompt = build_system_prompt({})
        assert "Unknown" in prompt or len(prompt) > 0

    def test_handles_invalid_json_string_gracefully(self):
        prompt = build_system_prompt("not-valid-json{{{")
        assert len(prompt) > 0


class TestValidateHistoryLength:
    def make_messages(self, n: int, chars_each: int = 10) -> list[dict]:
        return [{"role": "user", "content": "x" * chars_each} for _ in range(n)]

    def test_short_history_unchanged(self):
        messages = self.make_messages(5)
        result = validate_history_length(messages)
        assert result == messages

    def test_empty_history_unchanged(self):
        result = validate_history_length([])
        assert result == []

    def test_long_history_trimmed_to_min(self):
        # Create a history estimated at > 80k tokens
        # 80000 tokens * 4 chars = 320000 chars
        # Use 100 messages of 4000 chars each = 400000 chars
        messages = self.make_messages(100, chars_each=4000)
        result = validate_history_length(messages)
        assert len(result) <= len(messages)
        assert len(result) >= 20  # min messages kept

    def test_trimmed_history_keeps_most_recent(self):
        messages = [
            {"role": "user", "content": "early " + "x" * 4000},
        ] * 50 + [
            {"role": "user", "content": "recent message"},
        ]
        result = validate_history_length(messages)
        assert result[-1]["content"] == "recent message"
