import { Queue } from 'bullmq';
export interface AnalysisJobData {
    sessionId: string;
    userId: string;
}
export declare const analysisQueue: Queue<AnalysisJobData, any, string, AnalysisJobData, any, string>;
//# sourceMappingURL=queue.d.ts.map