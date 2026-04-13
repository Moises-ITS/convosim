import { ChatMessage, AnalysisScores } from '../types';
export declare function streamChat(systemPrompt: string, messages: ChatMessage[], correlationId?: string): AsyncGenerator<string>;
export declare function getOpeningMessage(systemPrompt: string, correlationId?: string): Promise<string>;
export declare function scoreTranscript(transcript: string, correlationId?: string): Promise<AnalysisScores>;
//# sourceMappingURL=llm.service.d.ts.map