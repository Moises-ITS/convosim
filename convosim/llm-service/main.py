import os
import logging
import time
import uuid
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from routers import chat, analysis
from services.stream import get_client

logger = logging.getLogger("convosim-llm")
logging.basicConfig(
    level=os.environ.get("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: verify Anthropic client can be created
    try:
        get_client()
        logger.info("Anthropic client initialized")
    except RuntimeError as e:
        logger.warning("Anthropic client initialization warning: %s", e)
    yield
    # Shutdown: nothing to clean up


app = FastAPI(
    title="ConvoSim LLM Service",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("BACKEND_ORIGIN", "http://localhost:3001")],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_request_logging(request: Request, call_next):
    correlation_id = request.headers.get("x-correlation-id", str(uuid.uuid4()))
    start = time.perf_counter()
    response: Response = await call_next(request)
    duration_ms = round((time.perf_counter() - start) * 1000, 2)
    response.headers["X-Correlation-Id"] = correlation_id
    logger.info(
        "request path=%s method=%s status=%s duration_ms=%s correlation_id=%s",
        request.url.path,
        request.method,
        response.status_code,
        duration_ms,
        correlation_id,
    )
    return response

app.include_router(chat.router)
app.include_router(analysis.router)


@app.get("/health")
async def health() -> dict:
    model = os.environ.get("MODEL", "claude-sonnet-4-20250514")
    return {"status": "ok", "model": model}
