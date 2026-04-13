"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createSession = createSession;
exports.listSessions = listSessions;
exports.getSession = getSession;
exports.endSession = endSession;
exports.deleteSession = deleteSession;
const zod_1 = require("zod");
const sessionService = __importStar(require("../services/session.service"));
const llmService = __importStar(require("../services/llm.service"));
const db_1 = require("../config/db");
const errorHandler_1 = require("../middleware/errorHandler");
const createSessionSchema = zod_1.z.object({
    scenarioId: zod_1.z.string().uuid(),
    personaId: zod_1.z.string().uuid(),
});
async function createSession(req, res) {
    const { scenarioId, personaId } = createSessionSchema.parse(req.body);
    // Fetch persona + scenario to build system prompt
    const personaResult = await db_1.db.query('SELECT p.*, s.type AS scenario_type, s.title AS scenario_title, s.description AS scenario_description FROM personas p JOIN scenarios s ON s.id = p.scenario_id WHERE p.id = $1 AND p.scenario_id = $2', [personaId, scenarioId]);
    if (!personaResult.rows[0])
        throw new errorHandler_1.NotFoundError('Persona');
    const p = personaResult.rows[0];
    const systemPromptPayload = JSON.stringify({
        name: p.name,
        role: p.role,
        mood: p.mood,
        agenda: p.agenda,
        backstory: p.backstory,
        extra_vars: p.extra_vars,
        scenario_type: p.scenario_type,
        scenario_title: p.scenario_title,
    });
    const openingMessage = await llmService.getOpeningMessage(systemPromptPayload);
    const { session } = await sessionService.createSession({
        userId: req.user.userId,
        scenarioId,
        personaId,
        systemPrompt: systemPromptPayload,
        openingMessage,
    });
    res.status(201).json({ success: true, data: { session, openingMessage } });
}
async function listSessions(req, res) {
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const cursor = req.query.cursor;
    const result = await sessionService.listSessions({
        userId: req.user.userId,
        limit,
        cursor,
    });
    res.json({ success: true, ...result });
}
async function getSession(req, res) {
    const session = await sessionService.getSession(req.params.id, req.user.userId);
    res.json({ success: true, data: session });
}
async function endSession(req, res) {
    const session = await sessionService.endSession(req.params.id, req.user.userId);
    res.json({ success: true, data: session });
}
async function deleteSession(req, res) {
    await sessionService.deleteSession(req.params.id, req.user.userId);
    res.status(204).send();
}
//# sourceMappingURL=sessions.controller.js.map