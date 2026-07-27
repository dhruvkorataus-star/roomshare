import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImageIcon, MapPin, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import { deleteListing, fetchListing, startConversation, type Listing } from '../lib/api';
import styles from './ListingDetail.module.css';

function postedAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [activePhoto, setActivePhoto] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [messaging, setMessaging] = useState(false);

  async function handleMessage() {
    if (!listing) return;
    if (!token) {
      navigate('/login');
      return;
    }

    setMessaging(true);
    try {
      const conversationId = await startConversation(token, listing.id);
      navigate(`/messages/${conversationId}`);
    } catch (err) {
      setError((err as Error).message);
      setMessaging(false);
    }
  }

  async function handleDelete() {
    if (!listing || !token) return;
    if (!window.confirm('Delete this listing? This cannot be undone.')) return;

    setDeleting(true);
    try {
      await deleteListing(token, listing.id);
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
      setDeleting(false);
    }
  }

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    setActivePhoto(0);
    fetchListing(id)
      .then(setListing)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className={styles.page}>
        <Spinner label="Loading room" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className={styles.page}>
        <p className={styles.error}>{error || 'That room listing no longer exists.'}</p>
        <Link to="/" className={styles.back}>
          <ArrowLeft size={15} strokeWidth={2.2} />
          Back to all rooms
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <Link to="/" className={styles.back}>
        <ArrowLeft size={15} strokeWidth={2.2} />
        All rooms
      </Link>

      {listing.photos.length > 0 ? (
        <>
          <div className={styles.gallery}>
            <img src={listing.photos[activePhoto].url} alt={listing.title} />
          </div>

          {listing.photos.length > 1 && (
            <div className={styles.thumbs}>
              {listing.photos.map((photo, index) => (
                <button
                  key={photo.id}
                  type="button"
                  className={index === activePhoto ? styles.thumbActive : styles.thumb}
                  onClick={() => setActivePhoto(index)}
                  aria-label={`View photo ${index + 1}`}
                >
                  <img src={photo.url} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className={styles.photo}>
          <ImageIcon size={28} strokeWidth={1.4} />
          <span>No photos for this room yet</span>
        </div>
      )}

      <div className={styles.layout}>
        <div className={styles.main}>
          <h1 className={styles.title}>{listing.title}</h1>
          <p className={styles.meta}>
            <MapPin size={14} strokeWidth={2} />
            {listing.suburb}
            <span className={styles.dot}>·</span>
            {listing.roomType} room
          </p>
          <p className={styles.description}>{listing.description}</p>
        </div>

        <aside className={styles.side}>
          <p className={styles.price}>
            ${listing.rent} <span className={styles.per}>/ week</span>
          </p>

          {listing.community && (
            <p className={styles.communityRow}>
              Prefers <span className={styles.tag}>{listing.community}</span>
            </p>
          )}

          <div className={styles.poster}>
            <span className={styles.posterName}>{listing.user.name}</span>
            <span className={styles.posted}>Posted {postedAgo(listing.createdAt)}</span>
          </div>

          {user?.id === listing.user.id ? (
            <div className={styles.ownerActions}>
              <Link to={`/listings/${listing.id}/edit`} className={styles.editBtn}>
                <Pencil size={14} strokeWidth={2.2} />
                Edit
              </Link>
              <button
                type="button"
                className={styles.deleteBtn}
                onClick={handleDelete}
                disabled={deleting}
              >
                <Trash2 size={14} strokeWidth={2.2} />
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={styles.messageBtn}
              onClick={handleMessage}
              disabled={messaging}
            >
              <MessageSquare size={15} strokeWidth={2.2} />
              {messaging ? 'Opening…' : 'Message host'}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
