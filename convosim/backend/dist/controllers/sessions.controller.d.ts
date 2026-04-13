import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
export declare function createSession(req: AuthenticatedRequest, res: Response): Promise<void>;
export declare function listSessions(req: AuthenticatedRequest, res: Response): Promise<void>;
export declare function getSession(req: AuthenticatedRequest, res: Response): Promise<void>;
export declare function endSession(req: AuthenticatedRequest, res: Response): Promise<void>;
export declare function deleteSession(req: AuthenticatedRequest, res: Response): Promise<void>;
//# sourceMappingURL=sessions.controller.d.ts.map