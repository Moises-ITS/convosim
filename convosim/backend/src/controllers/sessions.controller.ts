import { Response } from 'express';
import { z } from 'zod';
import * as sessionService from '../services/session.service';
import * as llmService from '../services/llm.service';
import { db } from '../config/db';
import { AuthenticatedRequest } from '../types';
import { NotFoundError } from '../middleware/errorHandler';

const createSessionSchema = z.object({
  scenarioId: z.string().uuid(),
  personaId: z.string().uuid(),
});

export async function createSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { scenarioId, personaId } = createSessionSchema.parse(req.body);

  // Fetch persona + scenario to build system prompt
  const personaResult = await db.query(
    'SELECT p.*, s.type AS scenario_type, s.title AS scenario_title, s.description AS scenario_description FROM personas p JOIN scenarios s ON s.id = p.scenario_id WHERE p.id = $1 AND p.scenario_id = $2',
    [personaId, scenarioId]
  );
  if (!personaResult.rows[0]) throw new NotFoundError('Persona');

  const p = personaResult.rows[0];
  const systemPromptPayload = JSON.stringify({
    name: p.name,
    role: p.role,
    mood: p.mood,
    agenda: p.agenda,
    backstory: p.backstory,
    extra_vars: p.extra_vars,
    scenario_type: p.scenario_type,
    scenario_title: p.scenario_title,
  });

  const openingMessage = await llmService.getOpeningMessage(systemPromptPayload);

  const { session } = await sessionService.createSession({
    userId: req.user.userId,
    scenarioId,
    personaId,
    systemPrompt: systemPromptPayload,
    openingMessage,
  });

  res.status(201).json({ success: true, data: { session, openingMessage } });
}

export async function listSessions(req: AuthenticatedRequest, res: Response): Promise<void> {
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const cursor = req.query.cursor as string | undefined;

  const result = await sessionService.listSessions({
    userId: req.user.userId,
    limit,
    cursor,
  });
  res.json({ success: true, ...result });
}

export async function getSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  const session = await sessionService.getSession(req.params.id, req.user.userId);
  res.json({ success: true, data: session });
}

export async function endSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  const session = await sessionService.endSession(req.params.id, req.user.userId);
  res.json({ success: true, data: session });
}

export async function deleteSession(req: AuthenticatedRequest, res: Response): Promise<void> {
  await sessionService.deleteSession(req.params.id, req.user.userId);
  res.status(204).send();
}
