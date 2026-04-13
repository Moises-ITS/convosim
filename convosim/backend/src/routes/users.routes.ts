import { Router, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { db } from '../config/db';
import { AuthenticatedRequest } from '../types';
import { ValidationError } from '../middleware/errorHandler';
import { z } from 'zod';

const router = Router();

router.use(authenticate as never);

router.get('/me', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const result = await db.query(
    `SELECT u.id, u.email, u.name, u.role, u.created_at, u.updated_at,
            COUNT(DISTINCT s.id) AS total_sessions,
            COUNT(DISTINCT r.id) AS total_reports
     FROM users u
     LEFT JOIN sessions s ON s.user_id = u.id
     LEFT JOIN reports r ON r.session_id = s.id
     WHERE u.id = $1
     GROUP BY u.id`,
    [req.user.userId]
  );
  res.json({ success: true, data: result.rows[0] });
}));

const updateSchema = z.object({
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
}).refine(data => Object.keys(data).length > 0, { message: 'No fields to update' });

router.post('/me', asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { name, email } = updateSchema.parse(req.body);

  const setClauses: string[] = [];
  const values: string[] = [];
  let idx = 1;

  if (name !== undefined) { setClauses.push(`name = $${idx++}`); values.push(name); }
  if (email !== undefined) { setClauses.push(`email = $${idx++}`); values.push(email.toLowerCase()); }

  if (setClauses.length === 0) throw new ValidationError('No fields to update');

  values.push(req.user.userId);
  const result = await db.query(
    `UPDATE users SET ${setClauses.join(', ')} WHERE id = $${idx} RETURNING id, email, name, role, created_at, updated_at`,
    values
  );
  res.json({ success: true, data: result.rows[0] });
}));

export default router;
