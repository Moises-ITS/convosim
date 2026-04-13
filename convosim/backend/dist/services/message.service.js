"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMessage = sendMessage;
exports.getMessages = getMessages;
const db_1 = require("../config/db");
const redis_1 = require("../config/redis");
const llm_service_1 = require("./llm.service");
const errorHandler_1 = require("../middleware/errorHandler");
const logger_1 = require("../utils/logger");
const MAX_CONTENT_LENGTH = 2000;
const SESSION_TTL = 7200;
async function sendMessage(params) {
    const { sessionId, userId, content, res, correlationId } = params;
    if (content.length > MAX_CONTENT_LENGTH) {
        throw new errorHandler_1.ValidationError(`Message exceeds ${MAX_CONTENT_LENGTH} characters`);
    }
    // Load session state from Redis
    const raw = await redis_1.redis.get((0, redis_1.sessionKey)(sessionId));
    if (!raw)
        throw new errorHandler_1.NotFoundError('Session (expired or not found)');
    const state = JSON.parse(raw);
    if (state.userId !== userId)
        throw new errorHandler_1.ForbiddenError();
    // Persist user message
    await db_1.db.query(`INSERT INTO messages (id, session_id, role, content, created_at)
     VALUES (uuid_generate_v4(), $1, 'user', $2, NOW())`, [sessionId, content]);
    // Load conversation history (last 40 messages)
    const histResult = await db_1.db.query(`SELECT role, content FROM messages
     WHERE session_id = $1
     ORDER BY created_at ASC
     LIMIT 40`, [sessionId]);
    const history = histResult.rows.map(r => ({ role: r.role, content: r.content }));
    // Build system prompt payload for LLM service
    const systemPromptPayload = JSON.stringify({
        name: state.persona.name,
        role: state.persona.role,
        mood: state.persona.mood,
        agenda: state.persona.agenda,
        backstory: state.persona.backstory,
        extra_vars: state.persona.extra_vars,
        scenario_type: state.scenario.type,
        scenario_title: state.scenario.title,
    });
    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    let fullResponse = '';
    try {
        for await (const delta of (0, llm_service_1.streamChat)(systemPromptPayload, history, correlationId)) {
            fullResponse += delta;
            res.write(`data: ${JSON.stringify({ delta })}\n\n`);
        }
    }
    catch (err) {
        logger_1.logger.error({ err, sessionId }, 'LLM stream error');
        res.write(`data: ${JSON.stringify({ error: 'Stream error' })}\n\n`);
    }
    // Persist assistant response
    await db_1.db.query(`INSERT INTO messages (id, session_id, role, content, created_at)
     VALUES (uuid_generate_v4(), $1, 'assistant', $2, NOW())`, [sessionId, fullResponse]);
    // Update message count in Redis state
    state.messageCount += 2;
    await redis_1.redis.set((0, redis_1.sessionKey)(sessionId), JSON.stringify(state), 'EX', SESSION_TTL);
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
}
async function getMessages(params) {
    const { sessionId, userId, limit, offset } = params;
    // Verify ownership
    const sessionResult = await db_1.db.query('SELECT user_id FROM sessions WHERE id = $1', [sessionId]);
    if (!sessionResult.rows[0])
        throw new errorHandler_1.NotFoundError('Session');
    if (sessionResult.rows[0].user_id !== userId)
        throw new errorHandler_1.ForbiddenError();
    const result = await db_1.db.query(`SELECT id, session_id, role, content, token_count, created_at
     FROM messages
     WHERE session_id = $1
     ORDER BY created_at ASC
     LIMIT $2 OFFSET $3`, [sessionId, limit, offset]);
    return result.rows;
}
//# sourceMappingURL=message.service.js.map