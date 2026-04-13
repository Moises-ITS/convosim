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
exports.sendMessage = sendMessage;
exports.getMessages = getMessages;
const zod_1 = require("zod");
const messageService = __importStar(require("../services/message.service"));
const sendSchema = zod_1.z.object({
    content: zod_1.z.string().min(1).max(2000),
});
// SSE — not wrapped in asyncHandler; manages response lifecycle itself
function sendMessage(req, res) {
    const { content } = sendSchema.parse(req.body);
    messageService.sendMessage({
        sessionId: req.params.id,
        userId: req.user.userId,
        content,
        res,
        correlationId: req.correlationId,
    }).catch(err => {
        if (!res.headersSent) {
            res.status(500).json({ success: false, error: 'Internal error' });
        }
        else {
            res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
            res.end();
        }
    });
}
async function getMessages(req, res) {
    const limit = Math.min(parseInt(req.query.limit) || 50, 200);
    const offset = parseInt(req.query.offset) || 0;
    const messages = await messageService.getMessages({
        sessionId: req.params.id,
        userId: req.user.userId,
        limit,
        offset,
    });
    res.json({ success: true, data: messages });
}
//# sourceMappingURL=messages.controller.js.map