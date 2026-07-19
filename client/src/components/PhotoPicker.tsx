import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { uploadImage, type UploadedImage } from '../lib/api';
import styles from './PhotoPicker.module.css';

type Props = {
  token: string;
  photos: UploadedImage[];
  onChange: (photos: UploadedImage[]) => void;
  max?: number;
};

export default function PhotoPicker({ token, photos, onChange, max = 6 }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remaining = max - photos.length;

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, remaining);
    if (files.length === 0) return;

    setBusy(true);
    setError('');

    try {
      const uploaded: UploadedImage[] = [];
      for (const file of files) {
        uploaded.push(await uploadImage(token, file));
      }
      onChange([...photos, ...uploaded]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  function remove(publicId: string) {
    onChange(photos.filter((photo) => photo.publicId !== publicId));
  }

  return (
    <div>
      <div className={styles.grid}>
        {photos.map((photo, index) => (
          <div key={photo.publicId} className={styles.thumb}>
            <img src={photo.url} alt="" />
            {index === 0 && <span className={styles.cover}>Cover</span>}
            <button
              type="button"
              className={styles.remove}
              onClick={() => remove(photo.publicId)}
              aria-label="Remove photo"
            >
              <X size={13} strokeWidth={2.6} />
            </button>
          </div>
        ))}

        {remaining > 0 && (
          <button
            type="button"
            className={styles.add}
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          >
            {busy ? (
              <Loader2 size={18} className={styles.spin} />
            ) : (
              <>
                <ImagePlus size={18} strokeWidth={1.8} />
                <span>Add photos</span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        className={styles.hidden}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFiles}
      />

      {error && <p className={styles.error}>{error}</p>}
      <p className={styles.hint}>
        {photos.length === 0
          ? 'Add up to 6 photos. The first one is used as the cover.'
          : `${photos.length} of ${max} added. The first one is the cover.`}
      </p>
    </div>
  );
}
