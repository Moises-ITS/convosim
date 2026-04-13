import { Request } from 'express';

// ─── Domain Models ────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string;
  hashed_password: string;
  role: 'user' | 'admin';
  created_at: Date;
  updated_at: Date;
}

export interface Scenario {
  id: string;
  type: string;
  title: string;
  description: string;
  default_persona_vars: Record<string, unknown>;
  created_at: Date;
}

export interface Persona {
  id: string;
  scenario_id: string;
  name: string;
  role: string;
  mood: string;
  agenda: string;
  backstory: string;
  extra_vars: Record<string, unknown>;
}

export type SessionStatus = 'created' | 'active' | 'ended' | 'analyzed';

export interface Session {
  id: string;
  user_id: string;
  scenario_id: string;
  persona_id: string;
  status: SessionStatus;
  started_at: Date;
  ended_at: Date | null;
}

export interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  token_count: number | null;
  embedding: number[] | null;
  created_at: Date;
}

export interface Report {
  id: string;
  session_id: string;
  clarity_score: number;
  confidence_score: number;
  relevance_score: number;
  filler_word_count: number;
  top_strength: string | null;
  top_improvement: string | null;
  full_feedback: string | null;
  generated_at: Date;
}

export interface RefreshToken {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
}

// ─── Redis Session State ──────────────────────────────────────────────────────

export interface SessionState {
  sessionId: string;
  userId: string;
  personaId: string;
  scenario: {
    id: string;
    type: string;
    title: string;
  };
  persona: {
    id: string;
    name: string;
    role: string;
    mood: string;
    agenda: string;
    backstory: string;
    extra_vars: Record<string, unknown>;
  };
  messageCount: number;
  startedAt: string;
}

// ─── LLM ─────────────────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AnalysisScores {
  clarity_score: number;
  confidence_score: number;
  relevance_score: number;
  filler_word_count: number;
  top_strength: string | null;
  top_improvement: string | null;
  full_feedback: string | null;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface JwtPayload {
  userId: string;
  email: string;
  role: string;
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export interface PaginatedResult<T> {
  data: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

// ─── Express augmentation ─────────────────────────────────────────────────────

export interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    role: string;
  };
  correlationId?: string;
}
