import { env } from './config/env';
import { checkDbConnection } from './config/db';
import { redis } from './config/redis';
import { logger } from './utils/logger';
import app from './app';

async function start(): Promise<void> {
  logger.info('Connecting to database...');
  await checkDbConnection();
  logger.info('Database connected');

  logger.info('Connecting to Redis...');
  await redis.connect();
  await redis.ping();
  logger.info('Redis connected');

  const server = app.listen(env.PORT, () => {
    logger.info(`Server listening on port ${env.PORT}`);
  });

  const shutdown = async (): Promise<void> => {
    logger.info('Shutting down gracefully...');
    server.close(async () => {
      await redis.quit();
      logger.info('Shutdown complete');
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
