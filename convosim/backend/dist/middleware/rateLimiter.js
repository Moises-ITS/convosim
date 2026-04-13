"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.messageLimiter = exports.sessionCreateLimiter = exports.authLimiter = void 0;
exports.createRateLimiter = createRateLimiter;
const redis_1 = require("../config/redis");
function createRateLimiter(options) {
    const { windowMs, maxRequests, route } = options;
    return async (req, res, next) => {
        const identifier = req.user?.userId ?? req.ip ?? 'unknown';
        const key = (0, redis_1.rateLimitKey)(route, identifier);
        const now = Date.now();
        const windowStart = now - windowMs;
        const pipeline = redis_1.redis.pipeline();
        pipeline.zremrangebyscore(key, '-inf', windowStart);
        pipeline.zcard(key);
        pipeline.zadd(key, now, `${now}-${Math.random()}`);
        pipeline.pexpire(key, windowMs);
        const results = await pipeline.exec();
        const currentCount = results?.[1]?.[1] ?? 0;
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
exports.authLimiter = createRateLimiter({
    route: 'auth',
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 10,
});
exports.sessionCreateLimiter = createRateLimiter({
    route: 'session_create',
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 5,
});
exports.messageLimiter = createRateLimiter({
    route: 'message',
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 30,
});
//# sourceMappingURL=rateLimiter.js.map