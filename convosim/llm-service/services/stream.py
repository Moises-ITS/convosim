import os
from typing import AsyncGenerator
import anthropic

_client: anthropic.AsyncAnthropic | None = None


def get_client() -> anthropic.AsyncAnthropic:
    global _client
    if _client is None:
        api_key = os.environ.get("ANTHROPIC_API_KEY")
        if not api_key:
            raise RuntimeError("ANTHROPIC_API_KEY environment variable is not set")
        _client = anthropic.AsyncAnthropic(api_key=api_key)
    return _client


MODEL = os.environ.get("MODEL", "claude-sonnet-4-20250514")


async def stream_completion(
    system: str,
    messages: list[dict],
) -> AsyncGenerator[str, None]:
    """Stream text deltas from the Anthropic API."""
    client = get_client()
    async with client.messages.stream(
        model=MODEL,
        max_tokens=1024,
        system=system,
        messages=messages,
    ) as stream:
        async for text in stream.text_stream:
            yield text


async def complete(system: str, messages: list[dict]) -> str:
    """Non-streaming completion for analysis and opening messages."""
    client = get_client()
    response = await client.messages.create(
        model=MODEL,
        max_tokens=2048,
        system=system,
        messages=messages,
    )
    content = response.content[0]
    if hasattr(content, "text"):
        return content.text
    return ""
