import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import { Router } from 'express';
export declare function getReport(req: AuthenticatedRequest, res: Response): Promise<void>;
export declare function getUserReports(req: AuthenticatedRequest, res: Response): Promise<void>;
export declare function createReportRouter(): Router;
//# sourceMappingURL=reports.controller.d.ts.map