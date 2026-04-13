"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analysisQueue = void 0;
const bullmq_1 = require("bullmq");
const redis_1 = require("./redis");
exports.analysisQueue = new bullmq_1.Queue('analysis', {
    connection: redis_1.redis,
    defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
        removeOnComplete: 100,
        removeOnFail: 50,
    },
});
//# sourceMappingURL=queue.js.map