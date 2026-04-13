import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
interface RateLimitOptions {
    windowMs: number;
    maxRequests: number;
    route: string;
}
export declare function createRateLimiter(options: RateLimitOptions): (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const authLimiter: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const sessionCreateLimiter: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const messageLimiter: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
export {};
//# sourceMappingURL=rateLimiter.d.ts.map