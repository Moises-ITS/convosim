import { Response } from 'express';
import { Message } from '../types';
export declare function sendMessage(params: {
    sessionId: string;
    userId: string;
    content: string;
    res: Response;
    correlationId?: string;
}): Promise<void>;
export declare function getMessages(params: {
    sessionId: string;
    userId: string;
    limit: number;
    offset: number;
}): Promise<Message[]>;
//# sourceMappingURL=message.service.d.ts.map