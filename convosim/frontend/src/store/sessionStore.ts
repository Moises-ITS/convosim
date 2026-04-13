import { create } from 'zustand';
import { Session, Message } from '../types';

interface SessionState {
  activeSession: Session | null;
  messages: Message[];
  isStreaming: boolean;
  setActiveSession: (session: Session | null) => void;
  addMessage: (message: Message) => void;
  setMessages: (messages: Message[]) => void;
  appendToLastAssistantMessage: (delta: string) => void;
  addPendingAssistantMessage: () => void;
  setIsStreaming: (value: boolean) => void;
  clearSession: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  activeSession: null,
  messages: [],
  isStreaming: false,
  setActiveSession: (session) => set({ activeSession: session }),
  addMessage: (message) => set((s) => ({ messages: [...s.messages, message] })),
  setMessages: (messages) => set({ messages }),
  addPendingAssistantMessage: () =>
    set((s) => ({
      messages: [
        ...s.messages,
        {
          id: `pending-${Date.now()}`,
          session_id: s.activeSession?.id ?? '',
          role: 'assistant',
          content: '',
          token_count: null,
          created_at: new Date().toISOString(),
        },
      ],
    })),
  appendToLastAssistantMessage: (delta) =>
    set((s) => {
      const msgs = [...s.messages];
      const last = msgs[msgs.length - 1];
      if (last?.role === 'assistant') {
        msgs[msgs.length - 1] = { ...last, content: last.content + delta };
      }
      return { messages: msgs };
    }),
  setIsStreaming: (value) => set({ isStreaming: value }),
  clearSession: () => set({ activeSession: null, messages: [], isStreaming: false }),
}));
