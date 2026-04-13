import { Queue } from 'bullmq';
import { redis } from './redis';

export interface AnalysisJobData {
  sessionId: string;
  userId: string;
}

export const analysisQueue = new Queue<AnalysisJobData>('analysis', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});
