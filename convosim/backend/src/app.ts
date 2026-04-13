import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import 'express-async-errors';
import { env } from './config/env';

import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';

import authRoutes from './routes/auth.routes';
import scenarioRoutes from './routes/scenarios.routes';
import sessionRoutes from './routes/sessions.routes';
import messageRoutes from './routes/messages.routes';
import reportRoutes from './routes/reports.routes';
import userRoutes from './routes/users.routes';
import { asyncHandler } from './utils/asyncHandler';
import { getReport } from './controllers/reports.controller';
import { authenticate } from './middleware/auth';

const app = express();
app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(requestLogger as never);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/scenarios', scenarioRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/sessions/:id/messages', messageRoutes);
app.use('/api/sessions/:id', authenticate as never, asyncHandler(getReport));
app.use('/api', reportRoutes);
app.use('/api/users', userRoutes);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// 404
app.use((_req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

app.use(errorHandler);

export default app;
