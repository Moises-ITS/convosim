import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { messageLimiter } from '../middleware/rateLimiter';
import * as messageController from '../controllers/messages.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router({ mergeParams: true });

router.use(authenticate as never);

router.post('/', messageLimiter as never, messageController.sendMessage as never);
router.get('/', asyncHandler(messageController.getMessages));

export default router;
