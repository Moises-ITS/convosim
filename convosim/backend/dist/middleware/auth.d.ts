import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
export declare function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction): void;
export declare function requireRole(role: string): (req: AuthenticatedRequest, _res: Response, next: NextFunction) => void;
//# sourceMappingURL=auth.d.ts.map