# ConvoSim

AI-powered conversation practice platform — rehearse high-stakes professional interactions against deeply characterized AI personas.

## Quick Start

```bash
cd convosim
cp .env.example .env
# Edit .env — fill in JWT_SECRET, JWT_REFRESH_SECRET, ANTHROPIC_API_KEY
docker compose up --build
# Wait for all services to be healthy, then seed the database:
docker compose exec backend npm run seed
```

## Production compose

```bash
cd convosim
cp .env.example .env
# set production values in .env (JWT secrets, FRONTEND_URL, ANTHROPIC_API_KEY)
docker compose -f docker-compose.prod.yml up --build -d
docker compose -f docker-compose.prod.yml exec backend npm run seed
```

The production stack serves the frontend on `http://localhost` and proxies `/api` through nginx to the backend.

## Services

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3001/api |
| LLM Service | http://localhost:8000 |
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |

## Scenarios

- Recruiter phone screen
- Industry networking event
- Alumni coffee chat
- Technical interview — system design
- Professor office hours — research ask

## Development

```bash
# Backend only (outside Docker)
cd backend
npm install
npm run dev        # HTTP server
npm run worker     # BullMQ worker (separate terminal)

# LLM service only
cd llm-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend only
cd frontend
npm install
npm run dev
```

## Tests

```bash
# Frontend unit tests
cd frontend && npm test

# Frontend e2e smoke tests (requires running app)
cd frontend && npm run test:e2e

# Backend tests
cd backend && npm test

# LLM service tests
cd llm-service && pytest -q
```

## Stack

- **Backend**: Node.js · Express · TypeScript
- **Worker**: BullMQ (same backend codebase, separate process)
- **LLM Service**: Python · FastAPI · Anthropic SDK
- **Frontend**: React · TypeScript · Vite · Zustand
- **Database**: PostgreSQL 16 · pgvector
- **Cache / Queue**: Redis 7 · BullMQ
