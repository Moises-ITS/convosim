from fastapi import APIRouter
from pydantic import BaseModel
from services.scorer import score_transcript

router = APIRouter(prefix="/analysis", tags=["analysis"])


class ScoreRequest(BaseModel):
    transcript: str


@router.post("/score")
async def score(req: ScoreRequest) -> dict:
    scores = await score_transcript(req.transcript)
    return scores
