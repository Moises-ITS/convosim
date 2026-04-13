"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSession = createSession;
exports.getSessionState = getSessionState;
exports.getSession = getSession;
exports.listSessions = listSessions;
exports.endSession = endSession;
exports.deleteSession = deleteSession;
const db_1 = require("../config/db");
const redis_1 = require("../config/redis");
const queue_1 = require("../config/queue");
const errorHandler_1 = require("../middleware/errorHandler");
const persona_service_1 = require("./persona.service");
const pagination_1 = require("../utils/pagination");
const SESSION_TTL = 7200; // 2 hours
async function createSession(params) {
    const { userId, scenarioId, personaId, systemPrompt: _system, openingMessage } = params;
    // Validate persona belongs to scenario
    const personaResult = await db_1.db.query('SELECT * FROM personas WHERE id = $1 AND scenario_id = $2', [personaId, scenarioId]);
    if (!personaResult.rows[0]) {
        throw new errorHandler_1.ValidationError('Persona does not belong to the specified scenario');
    }
    const scenarioResult = await db_1.db.query('SELECT * FROM scenarios WHERE id = $1', [scenarioId]);
    if (!scenarioResult.rows[0])
        throw new errorHandler_1.NotFoundError('Scenario');
    const persona = personaResult.rows[0];
    const scenario = scenarioResult.rows[0];
    // Insert session
    const sessionResult = await db_1.db.query(`INSERT INTO sessions (id, user_id, scenario_id, persona_id, status, started_at)
     VALUES (uuid_generate_v4(), $1, $2, $3, 'active', NOW())
     RETURNING *`, [userId, scenarioId, personaId]);
    const session = sessionResult.rows[0];
    // Seed Redis
    const state = (0, persona_service_1.buildSessionState)({ sessionId: session.id, userId, scenario, persona });
    await redis_1.redis.set((0, redis_1.sessionKey)(session.id), JSON.stringify(state), 'EX', SESSION_TTL);
    // Persist opening message
    await db_1.db.query(`INSERT INTO messages (id, session_id, role, content, created_at)
     VALUES (uuid_generate_v4(), $1, 'assistant', $2, NOW())`, [session.id, openingMessage]);
    return { session, openingMessage };
}
async function getSessionState(sessionId) {
    const raw = await redis_1.redis.get((0, redis_1.sessionKey)(sessionId));
    if (!raw)
        return null;
    return JSON.parse(raw);
}
async function getSession(sessionId, userId) {
    const result = await db_1.db.query('SELECT * FROM sessions WHERE id = $1', [sessionId]);
    if (!result.rows[0])
        throw new errorHandler_1.NotFoundError('Session');
    if (result.rows[0].user_id !== userId)
        throw new errorHandler_1.ForbiddenError();
    return result.rows[0];
}
async function listSessions(params) {
    const { userId, limit, cursor } = params;
    const fetchLimit = limit + 1;
    let query;
    let values;
    if (cursor) {
        const cursorDate = (0, pagination_1.decodeCursor)(cursor);
        query = `SELECT * FROM sessions WHERE user_id = $1 AND started_at < $2 ORDER BY started_at DESC LIMIT $3`;
        values = [userId, cursorDate, fetchLimit];
    }
    else {
        query = `SELECT * FROM sessions WHERE user_id = $1 ORDER BY started_at DESC LIMIT $2`;
        values = [userId, fetchLimit];
    }
    const result = await db_1.db.query(query, values);
    const rows = result.rows;
    const hasMore = rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = data[data.length - 1];
    const nextCursor = hasMore && lastRow
        ? Buffer.from(lastRow.started_at.toISOString()).toString('base64url')
        : null;
    return { data, nextCursor, hasMore };
}
async function endSession(sessionId, userId) {
    const session = await getSession(sessionId, userId);
    if (session.status === 'ended' || session.status === 'analyzed') {
        return session;
    }
    const result = await db_1.db.query(`UPDATE sessions SET status = 'ended', ended_at = NOW() WHERE id = $1 RETURNING *`, [sessionId]);
    // Remove from Redis
    await redis_1.redis.del((0, redis_1.sessionKey)(sessionId));
    // Enqueue analysis job (idempotent via jobId)
    await queue_1.analysisQueue.add('analyze', { sessionId, userId }, { jobId: `analysis-${sessionId}` });
    return result.rows[0];
}
async function deleteSession(sessionId, userId) {
    const session = await getSession(sessionId, userId);
    await db_1.db.query(`UPDATE sessions SET status = 'ended' WHERE id = $1`, [session.id]);
    await redis_1.redis.del((0, redis_1.sessionKey)(sessionId));
}
//# sourceMappingURL=session.service.js.map