"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const env_1 = require("./config/env");
const db_1 = require("./config/db");
const redis_1 = require("./config/redis");
const logger_1 = require("./utils/logger");
const app_1 = __importDefault(require("./app"));
async function start() {
    logger_1.logger.info('Connecting to database...');
    await (0, db_1.checkDbConnection)();
    logger_1.logger.info('Database connected');
    logger_1.logger.info('Connecting to Redis...');
    await redis_1.redis.connect();
    await redis_1.redis.ping();
    logger_1.logger.info('Redis connected');
    const server = app_1.default.listen(env_1.env.PORT, () => {
        logger_1.logger.info(`Server listening on port ${env_1.env.PORT}`);
    });
    const shutdown = async () => {
        logger_1.logger.info('Shutting down gracefully...');
        server.close(async () => {
            await redis_1.redis.quit();
            logger_1.logger.info('Shutdown complete');
            process.exit(0);
        });
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
}
start().catch(err => {
    console.error('Fatal startup error:', err);
    process.exit(1);
});
//# sourceMappingURL=server.js.map