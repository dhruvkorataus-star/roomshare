import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, SendHorizontal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMessages } from '../context/MessagesContext';
import Spinner from '../components/Spinner';
import {
  fetchConversation,
  sendMessage,
  type ChatMessage,
  type ConversationDetail,
} from '../lib/api';
import styles from './Conversation.module.css';

function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Conversation() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const { socket, markRead, setActiveConversation } = useMessages();
  const [conversation, setConversation] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!token || !id) return;
    setLoading(true);
    fetchConversation(token, id)
      .then((data) => {
        setConversation(data);
        setMessages(data.messages);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token, id]);

  // Tell the app which thread is open, so its incoming messages are treated as
  // read rather than raising the unread badge, and clear this thread's badge.
  useEffect(() => {
    if (!id) return;
    setActiveConversation(id);
    markRead(id);
    return () => setActiveConversation(null);
  }, [id, setActiveConversation, markRead]);

  useEffect(() => {
    if (!socket || !id) return;

    const handler = (payload: { conversationId: string; message: ChatMessage }) => {
      if (payload.conversationId !== id) return;
      // Guard against showing the same message twice if it also arrives in a refetch.
      setMessages((prev) =>
        prev.some((m) => m.id === payload.message.id) ? prev : [...prev, payload.message],
      );
    };

    socket.on('message:new', handler);
    return () => {
      socket.off('message:new', handler);
    };
  }, [socket, id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!token) return <Navigate to="/login" replace />;

  async function handleSend(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !token || !id) return;

    setSending(true);
    setError('');
    try {
      const message = await sendMessage(token, id, body);
      setMessages((prev) => [...prev, message]);
      setDraft('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <Spinner label="Loading conversation" />
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className={styles.page}>
        <p className={styles.error}>{error || 'This conversation is not available.'}</p>
        <Link to="/messages" className={styles.back}>
          <ArrowLeft size={15} strokeWidth={2.2} />
          Back to messages
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Link to="/messages" className={styles.back}>
        <ArrowLeft size={15} strokeWidth={2.2} />
        Messages
      </Link>

      <header className={styles.header}>
        <h1 className={styles.who}>{conversation.otherUser.name}</h1>
        <Link to={`/listings/${conversation.listing.id}`} className={styles.about}>
          about {conversation.listing.title}
        </Link>
      </header>

      <div className={styles.thread}>
        {messages.length === 0 && (
          <p className={styles.empty}>No messages yet — say hello and ask about the room.</p>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={message.senderId === user?.id ? styles.mine : styles.theirs}
          >
            <p className={styles.body}>{message.body}</p>
            <span className={styles.time}>{timeOf(message.createdAt)}</span>
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <form className={styles.composer} onSubmit={handleSend}>
        <input
          className={styles.input}
          placeholder="Write a message…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={2000}
        />
        <button className={styles.send} type="submit" disabled={sending || !draft.trim()}>
          <SendHorizontal size={16} strokeWidth={2.2} />
          Send
        </button>
      </form>
    </div>
  );
}
