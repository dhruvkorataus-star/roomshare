import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PhotoPicker from '../components/PhotoPicker';
import { createListing, type UploadedImage } from '../lib/api';
import styles from './PostListing.module.css';

const BLANK = {
  title: '',
  suburb: '',
  roomType: 'private',
  rent: '',
  community: '',
  description: '',
};

export default function PostListing() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(BLANK);
  const [photos, setPhotos] = useState<UploadedImage[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;

    setBusy(true);
    setError('');

    try {
      const listing = await createListing(token, {
        title: form.title.trim(),
        description: form.description.trim(),
        rent: Number(form.rent),
        suburb: form.suburb.trim(),
        roomType: form.roomType,
        community: form.community.trim() || undefined,
        photos,
      });
      navigate(`/listings/${listing.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Post a room</h1>
      <p className={styles.sub}>
        Tell people what they need to know before they travel out to inspect it.
      </p>

      <form className={styles.form} onSubmit={handleSubmit}>
        {error && <p className={styles.error}>{error}</p>}

        <label className={styles.field}>
          <span className={styles.label}>Title</span>
          <input
            className={styles.input}
            required
            placeholder="Sunny room in Parramatta"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </label>

        <div className={styles.field}>
          <span className={styles.label}>Photos</span>
          <PhotoPicker token={token} photos={photos} onChange={setPhotos} />
        </div>

        <div className={styles.row}>
          <label className={styles.field}>
            <span className={styles.label}>Suburb</span>
            <input
              className={styles.input}
              required
              placeholder="Parramatta"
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
              placeholder="320"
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
              placeholder="e.g. Gujarati"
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
            placeholder="Furnished room, 5 min walk to the station, bills included. Looking for a quiet, tidy housemate."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        <button className={styles.submit} type="submit" disabled={busy}>
          {busy ? 'Publishing…' : 'Publish listing'}
        </button>
      </form>
    </div>
  );
}
