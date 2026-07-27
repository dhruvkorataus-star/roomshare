import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ImageIcon, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import { deleteListing, fetchMyListings, type Listing } from '../lib/api';
import styles from './MyListings.module.css';

export default function MyListings() {
  const { token } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetchMyListings(token)
      .then(setListings)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (!token) return <Navigate to="/login" replace />;

  async function handleDelete(listing: Listing) {
    if (!token) return;
    if (!window.confirm(`Delete “${listing.title}”? This cannot be undone.`)) return;

    setRemovingId(listing.id);
    try {
      await deleteListing(token, listing.id);
      setListings((prev) => prev.filter((item) => item.id !== listing.id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>My listings</h1>
        <Link to="/post" className={styles.postBtn}>
          <Plus size={16} strokeWidth={2.4} />
          Post a listing
        </Link>
      </div>

      {loading && <Spinner label="Loading your listings" />}
      {error && <p className={styles.error}>{error}</p>}

      {!loading && !error && listings.length === 0 && (
        <p className={styles.empty}>
          You haven’t posted any rooms yet.{' '}
          <Link to="/post" className={styles.emptyLink}>
            Post your first one.
          </Link>
        </p>
      )}

      <div className={styles.list}>
        {listings.map((listing) => (
          <div key={listing.id} className={styles.row}>
            <Link to={`/listings/${listing.id}`} className={styles.thumb}>
              {listing.photos.length > 0 ? (
                <img src={listing.photos[0].url} alt="" loading="lazy" />
              ) : (
                <ImageIcon size={18} strokeWidth={1.6} />
              )}
            </Link>

            <div className={styles.info}>
              <Link to={`/listings/${listing.id}`} className={styles.name}>
                {listing.title}
              </Link>
              <p className={styles.meta}>
                <MapPin size={13} strokeWidth={2} />
                {listing.suburb}
                <span className={styles.dot}>·</span>${listing.rent}/week
                <span className={styles.dot}>·</span>
                {listing.roomType}
              </p>
            </div>

            <div className={styles.actions}>
              <Link to={`/listings/${listing.id}/edit`} className={styles.editBtn}>
                <Pencil size={14} strokeWidth={2.2} />
                <span className={styles.actionLabel}>Edit</span>
              </Link>
              <button
                type="button"
                className={styles.deleteBtn}
                onClick={() => handleDelete(listing)}
                disabled={removingId === listing.id}
              >
                <Trash2 size={14} strokeWidth={2.2} />
                <span className={styles.actionLabel}>
                  {removingId === listing.id ? 'Deleting…' : 'Delete'}
                </span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
