import { Persona, Scenario, SessionState } from '../types';
export declare function buildSessionState(params: {
    sessionId: string;
    userId: string;
    scenario: Scenario;
    persona: Persona;
}): SessionState;
export declare function buildSystemPromptPayload(state: SessionState): {
    name: string;
    role: string;
    mood: string;
    agenda: string;
    backstory: string;
    extra_vars: Record<string, unknown>;
    scenario_type: string;
    scenario_title: string;
};
//# sourceMappingURL=persona.service.d.ts.map