import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ImageIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMessages } from '../context/MessagesContext';
import Spinner from '../components/Spinner';
import { fetchConversations, type ConversationSummary } from '../lib/api';
import styles from './Messages.module.css';

export default function Messages() {
  const { token } = useAuth();
  const { unreadIds } = useMessages();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    fetchConversations(token)
      .then(setConversations)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (!token) return <Navigate to="/login" replace />;

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Messages</h1>

      {loading && <Spinner />}
      {error && <p className={styles.error}>{error}</p>}

      {!loading && !error && conversations.length === 0 && (
        <p className={styles.note}>
          No messages yet. Open a room you like and use “Message host” to start a conversation.
        </p>
      )}

      <div className={styles.list}>
        {conversations.map((conversation) => {
          const isUnread = unreadIds.has(conversation.id);
          return (
            <Link key={conversation.id} to={`/messages/${conversation.id}`} className={styles.row}>
              <div className={styles.thumb}>
                {conversation.listing.photoUrl ? (
                  <img src={conversation.listing.photoUrl} alt="" loading="lazy" />
                ) : (
                  <ImageIcon size={16} strokeWidth={1.6} />
                )}
              </div>

              <div className={styles.text}>
                <p className={styles.name}>{conversation.otherUser.name}</p>
                <p className={styles.listing}>{conversation.listing.title}</p>
                <p className={isUnread ? styles.previewUnread : styles.preview}>
                  {conversation.lastMessage ? conversation.lastMessage.body : 'No messages yet'}
                </p>
              </div>

              {isUnread && <span className={styles.unreadDot} aria-label="Unread" />}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
