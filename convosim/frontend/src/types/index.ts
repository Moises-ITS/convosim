export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  created_at: string;
  updated_at: string;
  total_sessions?: number;
  total_reports?: number;
}

export interface Scenario {
  id: string;
  type: string;
  title: string;
  description: string;
  default_persona_vars: Record<string, unknown>;
  created_at: string;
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
  started_at: string;
  ended_at: string | null;
}

export interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  token_count: number | null;
  created_at: string;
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
  generated_at: string;
  scenario_title?: string;
  started_at?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}
