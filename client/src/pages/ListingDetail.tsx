import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ImageIcon, MapPin } from 'lucide-react';
import { fetchListing, type Listing } from '../lib/api';
import styles from './ListingDetail.module.css';

function postedAgo(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

export default function ListingDetail() {
  const { id } = useParams();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    fetchListing(id)
      .then(setListing)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className={styles.page}>
        <p className={styles.note}>Loading room…</p>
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

      <div className={styles.photo}>
        <ImageIcon size={28} strokeWidth={1.4} />
        <span>Photos coming soon</span>
      </div>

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

          <p className={styles.hint}>Direct messaging is not built yet.</p>
        </aside>
      </div>
    </div>
  );
}
