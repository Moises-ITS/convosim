import Redis from 'ioredis';
export declare const redis: Redis;
export declare function sessionKey(sessionId: string): string;
export declare function rateLimitKey(route: string, identifier: string): string;
//# sourceMappingURL=redis.d.ts.map