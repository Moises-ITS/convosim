from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from services.persona_prompt import build_system_prompt, validate_history_length
from services.stream import stream_completion, complete
import json

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    system: str  # JSON-encoded persona payload or plain system prompt
    messages: list[dict]


class OpeningRequest(BaseModel):
    system: str  # JSON-encoded persona payload


async def _sse_generator(system_prompt: str, messages: list[dict]):
    try:
        async for delta in stream_completion(system_prompt, messages):
            yield f"data: {json.dumps({'delta': delta})}\n\n"
        yield "data: [DONE]\n\n"
    except Exception as e:
        yield f"data: {json.dumps({'error': str(e)})}\n\n"
        yield "data: [DONE]\n\n"


@router.post("/stream")
async def stream_chat(req: ChatRequest) -> StreamingResponse:
    system_prompt = build_system_prompt(req.system)
    trimmed_messages = validate_history_length(req.messages)

    return StreamingResponse(
        _sse_generator(system_prompt, trimmed_messages),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/opening")
async def opening_message(req: OpeningRequest) -> dict:
    system_prompt = build_system_prompt(req.system)
    opening_system = (
        system_prompt
        + "\n\nYou are starting the conversation. Deliver your opening line as you naturally would in this scenario. Be brief (1-3 sentences)."
    )
    content = await complete(
        system=opening_system,
        messages=[{"role": "user", "content": "[Start the conversation]"}],
    )
    return {"content": content}
