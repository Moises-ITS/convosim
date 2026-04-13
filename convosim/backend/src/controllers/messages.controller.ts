import { Response } from 'express';
import { z } from 'zod';
import * as messageService from '../services/message.service';
import { AuthenticatedRequest } from '../types';

const sendSchema = z.object({
  content: z.string().min(1).max(2000),
});

// SSE — not wrapped in asyncHandler; manages response lifecycle itself
export function sendMessage(req: AuthenticatedRequest, res: Response): void {
  const { content } = sendSchema.parse(req.body);
  messageService.sendMessage({
    sessionId: req.params.id,
    userId: req.user.userId,
    content,
    res,
    correlationId: req.correlationId,
  }).catch(err => {
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Internal error' });
    } else {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    }
  });
}

export async function getMessages(req: AuthenticatedRequest, res: Response): Promise<void> {
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const offset = parseInt(req.query.offset as string) || 0;

  const messages = await messageService.getMessages({
    sessionId: req.params.id,
    userId: req.user.userId,
    limit,
    offset,
  });
  res.json({ success: true, data: messages });
}
