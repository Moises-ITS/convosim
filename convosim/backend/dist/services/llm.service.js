"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamChat = streamChat;
exports.getOpeningMessage = getOpeningMessage;
exports.scoreTranscript = scoreTranscript;
const env_1 = require("../config/env");
const BASE_URL = env_1.env.LLM_SERVICE_URL;
async function* streamChat(systemPrompt, messages, correlationId) {
    const response = await fetch(`${BASE_URL}/chat/stream`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(correlationId ? { 'X-Correlation-Id': correlationId } : {}),
        },
        body: JSON.stringify({ system: systemPrompt, messages }),
    });
    if (!response.ok || !response.body) {
        throw new Error(`LLM service error: ${response.status}`);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
        const { done, value } = await reader.read();
        if (done)
            break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
            if (!line.startsWith('data: '))
                continue;
            const data = line.slice(6).trim();
            if (data === '[DONE]')
                return;
            try {
                const parsed = JSON.parse(data);
                if (parsed.delta)
                    yield parsed.delta;
            }
            catch {
                // Skip malformed SSE line
            }
        }
    }
}
async function getOpeningMessage(systemPrompt, correlationId) {
    const response = await fetch(`${BASE_URL}/chat/opening`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(correlationId ? { 'X-Correlation-Id': correlationId } : {}),
        },
        body: JSON.stringify({ system: systemPrompt }),
    });
    if (!response.ok) {
        throw new Error(`LLM service error on opening: ${response.status}`);
    }
    const data = await response.json();
    return data.content;
}
async function scoreTranscript(transcript, correlationId) {
    const response = await fetch(`${BASE_URL}/analysis/score`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(correlationId ? { 'X-Correlation-Id': correlationId } : {}),
        },
        body: JSON.stringify({ transcript }),
    });
    if (!response.ok) {
        throw new Error(`LLM service error on scoring: ${response.status}`);
    }
    return response.json();
}
//# sourceMappingURL=llm.service.js.map