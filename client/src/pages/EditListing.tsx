import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import { fetchListing, updateListing } from '../lib/api';
import styles from './PostListing.module.css';

export default function EditListing() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuth();
  const [form, setForm] = useState({
    title: '',
    suburb: '',
    roomType: 'private',
    rent: '',
    community: '',
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetchListing(id)
      .then((listing) => {
        // Only the owner may edit; anyone else is sent back to the listing.
        if (!user || user.id !== listing.user.id) {
          navigate(`/listings/${id}`, { replace: true });
          return;
        }
        setForm({
          title: listing.title,
          suburb: listing.suburb,
          roomType: listing.roomType,
          rent: String(listing.rent),
          community: listing.community ?? '',
          description: listing.description,
        });
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, user, navigate]);

  if (!token) {
    return (
      <div className={styles.page}>
        <p className={styles.error}>You need to be logged in to edit a listing.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <Spinner />
      </div>
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token || !id) return;

    setBusy(true);
    setError('');

    try {
      await updateListing(token, id, {
        title: form.title.trim(),
        description: form.description.trim(),
        rent: Number(form.rent),
        suburb: form.suburb.trim(),
        roomType: form.roomType,
        community: form.community.trim() || undefined,
      });
      navigate(`/listings/${id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Edit your listing</h1>
      <p className={styles.sub}>Photos can’t be changed here yet — delete and repost to swap them.</p>

      <form className={styles.form} onSubmit={handleSubmit}>
        {error && <p className={styles.error}>{error}</p>}

        <label className={styles.field}>
          <span className={styles.label}>Title</span>
          <input
            className={styles.input}
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </label>

        <div className={styles.row}>
          <label className={styles.field}>
            <span className={styles.label}>Suburb</span>
            <input
              className={styles.input}
              required
              value={form.suburb}
              onChange={(e) => setForm({ ...form, suburb: e.target.value })}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Room type</span>
            <select
              className={styles.input}
              value={form.roomType}
              onChange={(e) => setForm({ ...form, roomType: e.target.value })}
            >
              <option value="private">Private</option>
              <option value="shared">Shared</option>
            </select>
          </label>
        </div>

        <div className={styles.row}>
          <label className={styles.field}>
            <span className={styles.label}>Rent ($ per week)</span>
            <input
              className={styles.input}
              type="number"
              min="0"
              required
              value={form.rent}
              onChange={(e) => setForm({ ...form, rent: e.target.value })}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>
              Community <span className={styles.optional}>optional</span>
            </span>
            <input
              className={styles.input}
              value={form.community}
              onChange={(e) => setForm({ ...form, community: e.target.value })}
            />
          </label>
        </div>

        <label className={styles.field}>
          <span className={styles.label}>Description</span>
          <textarea
            className={`${styles.input} ${styles.textarea}`}
            required
            rows={6}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        <button className={styles.submit} type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
