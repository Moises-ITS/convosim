import { checkDbConnection } from './config/db';
import { redis } from './config/redis';
import { logger } from './utils/logger';
import { createAnalysisWorker } from './jobs/analysis.job';

async function start(): Promise<void> {
  logger.info('Worker: Connecting to database...');
  await checkDbConnection();
  logger.info('Worker: Database connected');

  logger.info('Worker: Connecting to Redis...');
  await redis.connect();
  await redis.ping();
  logger.info('Worker: Redis connected');

  const worker = createAnalysisWorker();
  logger.info('Worker: Analysis worker started (concurrency: 3)');

  const shutdown = async (): Promise<void> => {
    logger.info('Worker: Shutting down gracefully...');
    await worker.close();
    await redis.quit();
    logger.info('Worker: Shutdown complete');
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch(err => {
  console.error('Fatal worker startup error:', err);
  process.exit(1);
});
