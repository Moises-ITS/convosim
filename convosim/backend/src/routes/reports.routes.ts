import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as reportController from '../controllers/reports.controller';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate as never);

router.get('/users/me/reports', asyncHandler(reportController.getUserReports));

export default router;
