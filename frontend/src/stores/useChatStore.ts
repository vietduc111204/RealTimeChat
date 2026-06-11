import { chatService } from "@/services/chatService";
import type { Conversation, Message } from "@/types/chat";
import type { ChatState } from "@/types/store";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useAuthStore } from "./useAuthStore";
import { useSocketStore } from "./useSocketStore";

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      conversations: [],
      messages: {},
      activeConversationId: null,
      convoLoading: false,
      messageLoading: false,
      loading: false,

      setActiveConversation: (id) =>
        set((state) => {
          const { user } = useAuthStore.getState();
          if (!id || !user?._id) {
            return { activeConversationId: id };
          }

          return {
            activeConversationId: id,
            conversations: state.conversations.map((c) =>
              c._id === id
                ? {
                    ...c,
                    unreadCounts: {
                      ...(c.unreadCounts ?? {}),
                      [user._id]: 0,
                    },
                  }
                : c
            ),
          };
        }),

      reset: () => {
        set({
          conversations: [],
          messages: {},
          activeConversationId: null,
          convoLoading: false,
          messageLoading: false,
          loading: false,
        });
      },

      fetchConversations: async () => {
        try {
          set({ convoLoading: true });
          const { conversations } = await chatService.fetchConversations();
          set({ conversations, convoLoading: false });
        } catch (error) {
          console.error("Failed to fetch conversations:", error);
          set({ convoLoading: false });
        }
      },

      fetchMessages: async (conversationId) => {
        const { activeConversationId, messages } = get();
        const { user } = useAuthStore.getState();
        const convoId = conversationId ?? activeConversationId;
        if (!convoId) return;

        const current = messages[convoId];
        const nextCursor = current?.nextCursor === undefined ? "" : current.nextCursor;
        if (nextCursor === null) return;

        try {
          set({ messageLoading: true });
          const { messages: fetched, cursor } = await chatService.fetchMessages(
            convoId,
            nextCursor
          );

          const processed = fetched.map((m) => ({
            ...m,
            isOwn: m.senderId === user?._id,
          }));

          set((state) => {
            const prev = state.messages[convoId]?.items ?? [];
            const merged = prev.length > 0 ? [...processed, ...prev] : processed;

            return {
              messages: {
                ...state.messages,
                [convoId]: {
                  items: merged,
                  hasMore: !!cursor,
                  nextCursor: cursor ?? null,
                },
              },
            };
          });
        } catch (error) {
          console.error("Failed to fetch messages:", error);
        } finally {
          set({ messageLoading: false });
        }
      },

      sendDirectMessage: async (recipientId, content, imgUrl) => {
        const trimmed = content.trim();
        if (!trimmed) return;

        const { activeConversationId } = get();
        if (!activeConversationId) return;

        try {
          set({ loading: true });
          await chatService.sendDirectMessage(
            recipientId,
            trimmed,
            imgUrl,
            activeConversationId
          );
        } catch (error) {
          console.error("Failed to send direct message:", error);
          throw error;
        } finally {
          set({ loading: false });
        }
      },

      sendGroupMessage: async (conversationId, content, imgUrl) => {
        const trimmed = content.trim();
        if (!trimmed) return;

        try {
          set({ loading: true });
          await chatService.sendGroupMessage(conversationId, trimmed, imgUrl);
        } catch (error) {
          console.error("Failed to send group message:", error);
          throw error;
        } finally {
          set({ loading: false });
        }
      },

      addMessage: async (message) => {
        const { user } = useAuthStore.getState();
        const convoId = message.conversationId;

        const normalized: Message = {
          ...message,
          isOwn: message.senderId === user?._id,
        };

        set((state) => {
          const current = state.messages[convoId] ?? {
            items: [],
            hasMore: false,
            nextCursor: null,
          };

          if (current.items.some((m) => m._id === normalized._id)) {
            return state;
          }

          return {
            messages: {
              ...state.messages,
              [convoId]: {
                ...current,
                items: [...current.items, normalized],
              },
            },
          };
        });
      },

      updateConversation: (conversation: unknown) => {
        const next = conversation as Partial<Conversation> & { _id: string };
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c._id === next._id ? { ...c, ...next } : c
          ),
        }));
      },

      markAsSeen: async () => {
        const { user } = useAuthStore.getState();
        const { activeConversationId } = get();
        if (!activeConversationId || !user?._id) return;

        try {
          await chatService.markAsSeen(activeConversationId);
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c._id === activeConversationId
                ? {
                    ...c,
                    unreadCounts: {
                      ...(c.unreadCounts ?? {}),
                      [user._id]: 0,
                    },
                  }
                : c
            ),
          }));
        } catch (error) {
          console.error("Failed to mark as seen:", error);
        }
      },

      addConvo: (convo) => {
        set((state) => {
          const exists = state.conversations.some((c) => c._id === convo._id);
          if (exists) return state;
          return {
            conversations: [convo, ...state.conversations],
          };
        });
      },

      createConversation: async (type, name, memberIds) => {
        try {
          set({ loading: true });
          const conversation = await chatService.createConversation(type, name, memberIds);

          get().addConvo(conversation);
          set({ activeConversationId: conversation._id });
          useSocketStore.getState().socket?.emit("join-conversation", conversation._id);
        } catch (error) {
          console.error("Failed to create conversation:", error);
        } finally {
          set({ loading: false });
        }
      },
    }),
    {
      name: "chat-storage",
      partialize: (state) => ({ conversations: state.conversations }),
    }
  )
);
