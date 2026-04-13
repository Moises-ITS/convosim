"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createAnalysisWorker = createAnalysisWorker;
const bullmq_1 = require("bullmq");
const redis_1 = require("../config/redis");
const db_1 = require("../config/db");
const llm_service_1 = require("../services/llm.service");
const logger_1 = require("../utils/logger");
const FILLER_WORDS_REGEX = /\b(um+|uh+|like|you know|basically|literally|actually|kind of|sort of|i mean)\b/gi;
function countFillerWords(text) {
    return (text.match(FILLER_WORDS_REGEX) ?? []).length;
}
function buildTranscript(messages) {
    return messages
        .map(m => `${m.role === 'user' ? 'USER' : 'ASSISTANT'}: ${m.content}`)
        .join('\n\n');
}
async function processAnalysis(job) {
    const { sessionId } = job.data;
    logger_1.logger.info({ sessionId }, 'Starting analysis job');
    // Load all messages
    const msgResult = await db_1.db.query('SELECT * FROM messages WHERE session_id = $1 ORDER BY created_at ASC', [sessionId]);
    const messages = msgResult.rows;
    if (messages.length === 0) {
        logger_1.logger.warn({ sessionId }, 'No messages found for analysis');
        await db_1.db.query(`UPDATE sessions SET status = 'analyzed' WHERE id = $1`, [sessionId]);
        return;
    }
    const transcript = buildTranscript(messages);
    // Count filler words from user turns only
    const userTurns = messages.filter(m => m.role === 'user');
    const fillerWordCount = userTurns.reduce((acc, m) => acc + countFillerWords(m.content), 0);
    let scores;
    try {
        scores = await (0, llm_service_1.scoreTranscript)(transcript);
    }
    catch (err) {
        logger_1.logger.error({ err, sessionId }, 'Scoring failed, using fallback');
        scores = {
            clarity_score: 50,
            confidence_score: 50,
            relevance_score: 50,
            filler_word_count: fillerWordCount,
            top_strength: null,
            top_improvement: 'Unable to generate feedback at this time.',
            full_feedback: 'Analysis could not be completed. Please try again.',
        };
    }
    // Upsert report (idempotent)
    await db_1.db.query(`INSERT INTO reports
       (id, session_id, clarity_score, confidence_score, relevance_score,
        filler_word_count, top_strength, top_improvement, full_feedback, generated_at)
     VALUES (uuid_generate_v4(), $1, $2, $3, $4, $5, $6, $7, $8, NOW())
     ON CONFLICT (session_id) DO UPDATE SET
       clarity_score = EXCLUDED.clarity_score,
       confidence_score = EXCLUDED.confidence_score,
       relevance_score = EXCLUDED.relevance_score,
       filler_word_count = EXCLUDED.filler_word_count,
       top_strength = EXCLUDED.top_strength,
       top_improvement = EXCLUDED.top_improvement,
       full_feedback = EXCLUDED.full_feedback,
       generated_at = NOW()`, [
        sessionId,
        scores.clarity_score,
        scores.confidence_score,
        scores.relevance_score,
        fillerWordCount,
        scores.top_strength,
        scores.top_improvement,
        scores.full_feedback,
    ]);
    await db_1.db.query(`UPDATE sessions SET status = 'analyzed' WHERE id = $1`, [sessionId]);
    logger_1.logger.info({ sessionId }, 'Analysis job completed');
}
function createAnalysisWorker() {
    const worker = new bullmq_1.Worker('analysis', processAnalysis, {
        connection: redis_1.redis,
        concurrency: 3,
    });
    worker.on('failed', (job, err) => {
        logger_1.logger.error({ jobId: job?.id, err }, 'Analysis job failed');
    });
    return worker;
}
//# sourceMappingURL=analysis.job.js.map