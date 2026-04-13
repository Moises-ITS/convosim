import { Response, NextFunction } from 'express';
import { redis, rateLimitKey } from '../config/redis';
import { AuthenticatedRequest } from '../types';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  route: string;
}

export function createRateLimiter(options: RateLimitOptions) {
  const { windowMs, maxRequests, route } = options;

  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const identifier = req.user?.userId ?? req.ip ?? 'unknown';
    const key = rateLimitKey(route, identifier);
    const now = Date.now();
    const windowStart = now - windowMs;

    const pipeline = redis.pipeline();
    pipeline.zremrangebyscore(key, '-inf', windowStart);
    pipeline.zcard(key);
    pipeline.zadd(key, now, `${now}-${Math.random()}`);
    pipeline.pexpire(key, windowMs);

    const results = await pipeline.exec();
    const currentCount = (results?.[1]?.[1] as number) ?? 0;

    res.setHeader('X-RateLimit-Limit', maxRequests);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, maxRequests - currentCount - 1));
    res.setHeader('X-RateLimit-Reset', Math.ceil((now + windowMs) / 1000));

    if (currentCount >= maxRequests) {
      res.status(429).json({
        success: false,
        error: 'Too many requests',
        code: 'RATE_LIMITED',
      });
      return;
    }

    next();
  };
}

// Pre-built limiters
export const authLimiter = createRateLimiter({
  route: 'auth',
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 10,
});

export const refreshLimiter = createRateLimiter({
  route: 'auth_refresh',
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 20,
});

export const sessionCreateLimiter = createRateLimiter({
  route: 'session_create',
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 5,
});

export const messageLimiter = createRateLimiter({
  route: 'message',
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 30,
});
