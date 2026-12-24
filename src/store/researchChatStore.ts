import { create } from "zustand";

export interface ResearchMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  contextTitles?: string[];
  connectedContextTitles?: string[];
}

interface ResearchChatState {
  conversations: Record<string, ResearchMessage[]>;

  addMessage: (workspaceId: string, message: ResearchMessage) => void;

  appendMessageContent: (
    workspaceId: string,
    messageId: string,
    content: string
  ) => void;

  clearConversation: (workspaceId: string) => void;

  resetConversations: () => void;
}

export const useResearchChatStore = create<ResearchChatState>((set) => ({
  conversations: {},

  addMessage: (workspaceId, message) => {
    set((state) => ({
      conversations: {
        ...state.conversations,

        [workspaceId]: [...(state.conversations[workspaceId] ?? []), message],
      },
    }));
  },

  appendMessageContent: (workspaceId, messageId, content) => {
    set((state) => ({
      conversations: {
        ...state.conversations,

        [workspaceId]: (state.conversations[workspaceId] ?? []).map((message) =>
          message.id === messageId
            ? {
                ...message,
                content: message.content + content,
              }
            : message
        ),
      },
    }));
  },

  clearConversation: (workspaceId) => {
    set((state) => {
      const conversations = {
        ...state.conversations,
      };

      delete conversations[workspaceId];

      return { conversations };
    });
  },

  resetConversations: () => {
    set({ conversations: {} });
  },
}));
