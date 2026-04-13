import { Persona, Scenario, SessionState } from '../types';

export function buildSessionState(params: {
  sessionId: string;
  userId: string;
  scenario: Scenario;
  persona: Persona;
}): SessionState {
  return {
    sessionId: params.sessionId,
    userId: params.userId,
    personaId: params.persona.id,
    scenario: {
      id: params.scenario.id,
      type: params.scenario.type,
      title: params.scenario.title,
    },
    persona: {
      id: params.persona.id,
      name: params.persona.name,
      role: params.persona.role,
      mood: params.persona.mood,
      agenda: params.persona.agenda,
      backstory: params.persona.backstory,
      extra_vars: params.persona.extra_vars,
    },
    messageCount: 0,
    startedAt: new Date().toISOString(),
  };
}

// Builds the system prompt locally for use in the Node layer when needed.
// The full prompt building is done in persona_prompt.py in the LLM service.
export function buildSystemPromptPayload(state: SessionState): {
  name: string;
  role: string;
  mood: string;
  agenda: string;
  backstory: string;
  extra_vars: Record<string, unknown>;
  scenario_type: string;
  scenario_title: string;
} {
  return {
    name: state.persona.name,
    role: state.persona.role,
    mood: state.persona.mood,
    agenda: state.persona.agenda,
    backstory: state.persona.backstory,
    extra_vars: state.persona.extra_vars,
    scenario_type: state.scenario.type,
    scenario_title: state.scenario.title,
  };
}
