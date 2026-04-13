"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./config/db");
const redis_1 = require("./config/redis");
const logger_1 = require("./utils/logger");
const analysis_job_1 = require("./jobs/analysis.job");
async function start() {
    logger_1.logger.info('Worker: Connecting to database...');
    await (0, db_1.checkDbConnection)();
    logger_1.logger.info('Worker: Database connected');
    logger_1.logger.info('Worker: Connecting to Redis...');
    await redis_1.redis.connect();
    await redis_1.redis.ping();
    logger_1.logger.info('Worker: Redis connected');
    const worker = (0, analysis_job_1.createAnalysisWorker)();
    logger_1.logger.info('Worker: Analysis worker started (concurrency: 3)');
    const shutdown = async () => {
        logger_1.logger.info('Worker: Shutting down gracefully...');
        await worker.close();
        await redis_1.redis.quit();
        logger_1.logger.info('Worker: Shutdown complete');
        process.exit(0);
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
}
start().catch(err => {
    console.error('Fatal worker startup error:', err);
    process.exit(1);
});
//# sourceMappingURL=worker.js.map