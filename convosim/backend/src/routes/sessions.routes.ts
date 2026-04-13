import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { sessionCreateLimiter } from '../middleware/rateLimiter';
import * as sessionController from '../controllers/sessions.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate as never);

router.post('/', sessionCreateLimiter as never, asyncHandler(sessionController.createSession));
router.get('/', asyncHandler(sessionController.listSessions));
router.get('/:id', asyncHandler(sessionController.getSession));
router.post('/:id/end', asyncHandler(sessionController.endSession));
router.delete('/:id', asyncHandler(sessionController.deleteSession));

export default router;
