import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { connectSocket } from '../lib/socket';
import { fetchConversations, markConversationRead } from '../lib/api';

type MessagesState = {
  unreadIds: Set<string>;
  unreadCount: number;
  socket: Socket | null;
  markRead: (conversationId: string) => void;
  setActiveConversation: (conversationId: string | null) => void;
};

const MessagesContext = createContext<MessagesState | undefined>(undefined);

export function MessagesProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [unreadIds, setUnreadIds] = useState<Set<string>>(new Set());
  const [socket, setSocket] = useState<Socket | null>(null);
  // A ref, not state, so the socket handler always sees the latest value without
  // being torn down and recreated every time the open conversation changes.
  const activeIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token) {
      setUnreadIds(new Set());
      setSocket(null);
      return;
    }

    // Seed the badge from what is already unread when the session starts.
    fetchConversations(token)
      .then((conversations) => {
        setUnreadIds(new Set(conversations.filter((c) => c.unread).map((c) => c.id)));
      })
      .catch(() => {});

    const nextSocket = connectSocket(token);
    nextSocket.on('message:new', (payload: { conversationId: string }) => {
      // If the thread is already on screen, treat it as read rather than unread.
      if (payload.conversationId === activeIdRef.current) {
        markConversationRead(token, payload.conversationId).catch(() => {});
        return;
      }
      setUnreadIds((prev) => new Set(prev).add(payload.conversationId));
    });

    setSocket(nextSocket);
    return () => {
      nextSocket.close();
    };
  }, [token]);

  const markRead = useCallback(
    (conversationId: string) => {
      setUnreadIds((prev) => {
        if (!prev.has(conversationId)) return prev;
        const next = new Set(prev);
        next.delete(conversationId);
        return next;
      });
      if (token) markConversationRead(token, conversationId).catch(() => {});
    },
    [token],
  );

  const setActiveConversation = useCallback((conversationId: string | null) => {
    activeIdRef.current = conversationId;
  }, []);

  return (
    <MessagesContext.Provider
      value={{
        unreadIds,
        unreadCount: unreadIds.size,
        socket,
        markRead,
        setActiveConversation,
      }}
    >
      {children}
    </MessagesContext.Provider>
  );
}

export function useMessages() {
  const context = useContext(MessagesContext);
  if (!context) {
    throw new Error('useMessages must be used inside a MessagesProvider');
  }
  return context;
}
