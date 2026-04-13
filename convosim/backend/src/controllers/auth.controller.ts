import { Response } from 'express';
import { z } from 'zod';
import * as authService from '../services/auth.service';
import { AuthenticatedRequest } from '../types';
import { ValidationError } from '../middleware/errorHandler';

const registerSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(1).max(100),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const logoutSchema = z.object({
  refreshToken: z.string().min(1),
});

export async function register(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { email, name, password } = registerSchema.parse(req.body);
  const { user, tokens } = await authService.register(email, name, password);
  res.status(201).json({ success: true, data: { user, ...tokens } });
}

export async function login(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { email, password } = loginSchema.parse(req.body);
  const { user, tokens } = await authService.login(email, password);
  res.json({ success: true, data: { user, ...tokens } });
}

export async function refresh(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { refreshToken } = refreshSchema.parse(req.body);
  const tokens = await authService.refresh(refreshToken);
  res.json({ success: true, data: tokens });
}

export async function logout(req: AuthenticatedRequest, res: Response): Promise<void> {
  const { refreshToken } = logoutSchema.parse(req.body);
  await authService.logout(req.user.userId, refreshToken);
  res.status(204).send();
}
