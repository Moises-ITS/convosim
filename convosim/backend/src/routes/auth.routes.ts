import { Router } from 'express';
import { authLimiter, refreshLimiter } from '../middleware/rateLimiter';
import { authenticate } from '../middleware/auth';
import * as authController from '../controllers/auth.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.post('/register', authLimiter as never, asyncHandler(authController.register));
router.post('/login', authLimiter as never, asyncHandler(authController.login));
router.post('/refresh', refreshLimiter as never, asyncHandler(authController.refresh));
router.post('/logout', authenticate as never, asyncHandler(authController.logout));

export default router;
