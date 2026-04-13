import { db } from '../config/db';
import { redis, sessionKey } from '../config/redis';
import { analysisQueue } from '../config/queue';
import { Session, Scenario, Persona, SessionState, PaginatedResult } from '../types';
import { NotFoundError, ForbiddenError, ValidationError } from '../middleware/errorHandler';
import { buildSessionState } from './persona.service';
import { decodeCursor } from '../utils/pagination';

const SESSION_TTL = 7200; // 2 hours

export async function createSession(params: {
  userId: string;
  scenarioId: string;
  personaId: string;
  systemPrompt: string;
  openingMessage: string;
}): Promise<{ session: Session; openingMessage: string }> {
  const { userId, scenarioId, personaId, systemPrompt: _system, openingMessage } = params;

  // Validate persona belongs to scenario
  const personaResult = await db.query<Persona>(
    'SELECT * FROM personas WHERE id = $1 AND scenario_id = $2',
    [personaId, scenarioId]
  );
  if (!personaResult.rows[0]) {
    throw new ValidationError('Persona does not belong to the specified scenario');
  }

  const scenarioResult = await db.query<Scenario>(
    'SELECT * FROM scenarios WHERE id = $1',
    [scenarioId]
  );
  if (!scenarioResult.rows[0]) throw new NotFoundError('Scenario');

  const persona = personaResult.rows[0];
  const scenario = scenarioResult.rows[0];

  // Insert session
  const sessionResult = await db.query<Session>(
    `INSERT INTO sessions (id, user_id, scenario_id, persona_id, status, started_at)
     VALUES (uuid_generate_v4(), $1, $2, $3, 'active', NOW())
     RETURNING *`,
    [userId, scenarioId, personaId]
  );
  const session = sessionResult.rows[0];

  // Seed Redis
  const state: SessionState = buildSessionState({ sessionId: session.id, userId, scenario, persona });
  await redis.set(sessionKey(session.id), JSON.stringify(state), 'EX', SESSION_TTL);

  // Persist opening message
  await db.query(
    `INSERT INTO messages (id, session_id, role, content, created_at)
     VALUES (uuid_generate_v4(), $1, 'assistant', $2, NOW())`,
    [session.id, openingMessage]
  );

  return { session, openingMessage };
}

export async function getSessionState(sessionId: string): Promise<SessionState | null> {
  const raw = await redis.get(sessionKey(sessionId));
  if (!raw) return null;
  return JSON.parse(raw) as SessionState;
}

export async function getSession(sessionId: string, userId: string): Promise<Session> {
  const result = await db.query<Session>(
    'SELECT * FROM sessions WHERE id = $1',
    [sessionId]
  );
  if (!result.rows[0]) throw new NotFoundError('Session');
  if (result.rows[0].user_id !== userId) throw new ForbiddenError();
  return result.rows[0];
}

export async function listSessions(params: {
  userId: string;
  limit: number;
  cursor?: string;
}): Promise<PaginatedResult<Session>> {
  const { userId, limit, cursor } = params;
  const fetchLimit = limit + 1;

  let query: string;
  let values: unknown[];

  if (cursor) {
    const cursorDate = decodeCursor(cursor);
    query = `SELECT * FROM sessions WHERE user_id = $1 AND started_at < $2 ORDER BY started_at DESC LIMIT $3`;
    values = [userId, cursorDate, fetchLimit];
  } else {
    query = `SELECT * FROM sessions WHERE user_id = $1 ORDER BY started_at DESC LIMIT $2`;
    values = [userId, fetchLimit];
  }

  const result = await db.query<Session>(query, values);
  const rows = result.rows;
  const hasMore = rows.length > limit;
  const data = hasMore ? rows.slice(0, limit) : rows;

  const lastRow = data[data.length - 1];
  const nextCursor =
    hasMore && lastRow
      ? Buffer.from(lastRow.started_at.toISOString()).toString('base64url')
      : null;

  return { data, nextCursor, hasMore };
}

export async function endSession(sessionId: string, userId: string): Promise<Session> {
  const session = await getSession(sessionId, userId);

  if (session.status === 'ended' || session.status === 'analyzed') {
    return session;
  }

  const result = await db.query<Session>(
    `UPDATE sessions SET status = 'ended', ended_at = NOW() WHERE id = $1 RETURNING *`,
    [sessionId]
  );

  // Remove from Redis
  await redis.del(sessionKey(sessionId));

  // Enqueue analysis job (idempotent via jobId)
  await analysisQueue.add(
    'analyze',
    { sessionId, userId },
    { jobId: `analysis-${sessionId}` }
  );

  return result.rows[0];
}

export async function deleteSession(sessionId: string, userId: string): Promise<void> {
  const session = await getSession(sessionId, userId);
  await db.query(
    `UPDATE sessions SET status = 'ended' WHERE id = $1`,
    [session.id]
  );
  await redis.del(sessionKey(sessionId));
}
