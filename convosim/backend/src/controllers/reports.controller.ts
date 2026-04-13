import { Response } from 'express';
import { db } from '../config/db';
import { AuthenticatedRequest } from '../types';
import { NotFoundError, ForbiddenError } from '../middleware/errorHandler';
import { asyncHandler } from '../utils/asyncHandler';
import { Router } from 'express';
import { authenticate } from '../middleware/auth';

export async function getReport(req: AuthenticatedRequest, res: Response): Promise<void> {
  const sessionId = req.params.id;

  const sessionResult = await db.query(
    'SELECT user_id, status FROM sessions WHERE id = $1',
    [sessionId]
  );
  if (!sessionResult.rows[0]) throw new NotFoundError('Session');
  if (sessionResult.rows[0].user_id !== req.user.userId) throw new ForbiddenError();

  const reportResult = await db.query(
    'SELECT * FROM reports WHERE session_id = $1',
    [sessionId]
  );

  if (!reportResult.rows[0]) {
    res.status(202).json({ success: true, status: 'processing' });
    return;
  }

  res.json({ success: true, data: reportResult.rows[0] });
}

export async function getUserReports(req: AuthenticatedRequest, res: Response): Promise<void> {
  const result = await db.query(
    `SELECT r.*, s.scenario_id, sc.title AS scenario_title, s.started_at
     FROM reports r
     JOIN sessions s ON s.id = r.session_id
     JOIN scenarios sc ON sc.id = s.scenario_id
     WHERE s.user_id = $1
     ORDER BY r.generated_at DESC
     LIMIT 50`,
    [req.user.userId]
  );
  res.json({ success: true, data: result.rows });
}

// Report route wired into sessions router
export function createReportRouter(): Router {
  const router = Router({ mergeParams: true });
  router.use(authenticate as never);
  router.get('/:id/report', asyncHandler(getReport));
  return router;
}
