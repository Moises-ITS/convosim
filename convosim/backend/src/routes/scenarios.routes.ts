import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { db } from '../config/db';
import { NotFoundError } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../types';
import { Response } from 'express';

const router = Router();

router.use(authenticate as never);

router.get('/', asyncHandler(async (_req, res: Response) => {
  const result = await db.query(
    'SELECT * FROM scenarios ORDER BY title ASC'
  );
  res.json({ success: true, data: result.rows });
}));

router.get('/:id', asyncHandler(async (req, res: Response) => {
  const result = await db.query('SELECT * FROM scenarios WHERE id = $1', [req.params.id]);
  if (!result.rows[0]) throw new NotFoundError('Scenario');
  res.json({ success: true, data: result.rows[0] });
}));

router.get('/:id/personas', asyncHandler(async (req, res: Response) => {
  const result = await db.query(
    'SELECT * FROM personas WHERE scenario_id = $1',
    [req.params.id]
  );
  res.json({ success: true, data: result.rows });
}));

export default router;
