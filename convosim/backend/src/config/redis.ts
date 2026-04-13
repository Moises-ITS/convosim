import Redis from 'ioredis';
import { env } from './env';

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: null,
});

export function sessionKey(sessionId: string): string {
  return `session:${sessionId}`;
}

export function rateLimitKey(route: string, identifier: string): string {
  return `ratelimit:${route}:${identifier}`;
}
