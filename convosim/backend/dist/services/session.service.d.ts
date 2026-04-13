import { Session, SessionState, PaginatedResult } from '../types';
export declare function createSession(params: {
    userId: string;
    scenarioId: string;
    personaId: string;
    systemPrompt: string;
    openingMessage: string;
}): Promise<{
    session: Session;
    openingMessage: string;
}>;
export declare function getSessionState(sessionId: string): Promise<SessionState | null>;
export declare function getSession(sessionId: string, userId: string): Promise<Session>;
export declare function listSessions(params: {
    userId: string;
    limit: number;
    cursor?: string;
}): Promise<PaginatedResult<Session>>;
export declare function endSession(sessionId: string, userId: string): Promise<Session>;
export declare function deleteSession(sessionId: string, userId: string): Promise<void>;
//# sourceMappingURL=session.service.d.ts.map