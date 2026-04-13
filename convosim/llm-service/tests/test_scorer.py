import pytest
from unittest.mock import AsyncMock, patch
from services.scorer import count_filler_words, score_transcript


class TestCountFillerWords:
    def test_counts_um(self):
        assert count_filler_words("Um, I think um I should...") == 2

    def test_counts_like(self):
        assert count_filler_words("It was like, you know, like really fast.") == 3

    def test_case_insensitive(self):
        assert count_filler_words("UM and Um and um") == 3

    def test_counts_you_know(self):
        assert count_filler_words("You know what I mean? You know?") == 2

    def test_no_fillers(self):
        assert count_filler_words("The system scales horizontally.") == 0

    def test_empty_string(self):
        assert count_filler_words("") == 0

    def test_mixed_fillers(self):
        assert count_filler_words("Basically, I mean, it's literally like, um, yeah.") >= 4

    def test_word_boundary_respected(self):
        # "unlike" should not match "like"
        assert count_filler_words("Unlike other approaches") == 0


class TestScoreTranscript:
    @pytest.mark.asyncio
    async def test_returns_valid_scores(self):
        mock_response = '{"clarity_score": 70, "confidence_score": 65, "relevance_score": 80, "top_strength": "Clear opening", "top_improvement": "Use less filler", "full_feedback": "Good job overall."}'
        with patch("services.scorer.complete", new_callable=AsyncMock) as mock_complete:
            mock_complete.return_value = mock_response
            result = await score_transcript("USER: Hello\nASSISTANT: Hi")
        assert result["clarity_score"] == 70
        assert result["confidence_score"] == 65
        assert result["relevance_score"] == 80
        assert result["top_strength"] == "Clear opening"

    @pytest.mark.asyncio
    async def test_clamps_scores_to_0_100(self):
        mock_response = '{"clarity_score": 150, "confidence_score": -10, "relevance_score": 50, "top_strength": null, "top_improvement": "Fix it", "full_feedback": "Feedback."}'
        with patch("services.scorer.complete", new_callable=AsyncMock) as mock_complete:
            mock_complete.return_value = mock_response
            result = await score_transcript("transcript")
        assert result["clarity_score"] == 100
        assert result["confidence_score"] == 0

    @pytest.mark.asyncio
    async def test_fallback_on_llm_failure(self):
        with patch("services.scorer.complete", new_callable=AsyncMock) as mock_complete:
            mock_complete.side_effect = Exception("API error")
            result = await score_transcript("transcript")
        assert result["clarity_score"] == 50
        assert result["confidence_score"] == 50
        assert result["relevance_score"] == 50

    @pytest.mark.asyncio
    async def test_fallback_on_invalid_json(self):
        with patch("services.scorer.complete", new_callable=AsyncMock) as mock_complete:
            mock_complete.return_value = "This is not JSON at all."
            result = await score_transcript("transcript")
        assert 0 <= result["clarity_score"] <= 100
