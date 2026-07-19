import { Link } from 'react-router-dom';
import { ImageIcon, MapPin } from 'lucide-react';
import type { Listing } from '../lib/api';
import styles from './ListingCard.module.css';

export default function ListingCard({ listing }: { listing: Listing }) {
  return (
    <Link to={`/listings/${listing.id}`} className={styles.card}>
      <div className={styles.photo}>
        {listing.photos.length > 0 ? (
          <img src={listing.photos[0].url} alt="" loading="lazy" />
        ) : (
          <ImageIcon size={20} strokeWidth={1.6} />
        )}
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>{listing.title}</h3>

        <p className={styles.meta}>
          <MapPin size={13} strokeWidth={2} />
          {listing.suburb}
          <span className={styles.dot}>·</span>
          {listing.roomType} room
        </p>

        <p className={styles.price}>
          ${listing.rent} <span className={styles.per}>/ week</span>
        </p>

        <div className={styles.foot}>
          {listing.community && <span className={styles.tag}>{listing.community}</span>}
          <span className={styles.poster}>{listing.user.name}</span>
        </div>
      </div>
    </Link>
  );
}
