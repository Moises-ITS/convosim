"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestLogger = requestLogger;
const uuid_1 = require("uuid");
const logger_1 = require("../utils/logger");
function requestLogger(req, res, next) {
    const correlationId = (0, uuid_1.v4)();
    req.correlationId = correlationId;
    res.setHeader('X-Correlation-Id', correlationId);
    const start = Date.now();
    res.on('finish', () => {
        logger_1.logger.info({
            correlationId,
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            durationMs: Date.now() - start,
            userId: req.user?.userId,
        });
    });
    next();
}
//# sourceMappingURL=requestLogger.js.map