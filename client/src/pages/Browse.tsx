import { useEffect, useState, type FormEvent } from 'react';
import { Camera, MessageCircle, Search, SlidersHorizontal } from 'lucide-react';
import ListingCard from '../components/ListingCard';
import Spinner from '../components/Spinner';
import { fetchListings, type Listing, type ListingFilters } from '../lib/api';
import styles from './Browse.module.css';

const POPULAR_SUBURBS = ['Cranbourne', 'Tarneit', 'Footscray'];
const EMPTY: ListingFilters = { suburb: '', community: '', maxRent: '' };

export default function Browse() {
  const [form, setForm] = useState<ListingFilters>(EMPTY);
  const [applied, setApplied] = useState<ListingFilters>({});
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetchListings(applied)
      .then(setListings)
      .catch(() => setError('Could not load listings. Is the API server running?'))
      .finally(() => setLoading(false));
  }, [applied]);

  const hasFilters = Boolean(form.suburb || form.community || form.maxRent);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setApplied({ ...form });
  }

  function searchSuburb(suburb: string) {
    const next = { ...form, suburb };
    setForm(next);
    setApplied(next);
  }

  function clearFilters() {
    setForm(EMPTY);
    setApplied({});
  }

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <h1 className={styles.heading}>
            Find a room
            <br />
            to <span className={styles.accent}>share.</span>
          </h1>
          <p className={styles.sub}>
            People already living here list their spare rooms, with photos and the details that
            help you decide before you travel out to inspect.
          </p>

          <form className={styles.search} onSubmit={handleSubmit}>
            <label className={styles.field}>
              <span className={styles.label}>Where</span>
              <input
                className={styles.input}
                placeholder="Suburb"
                value={form.suburb}
                onChange={(e) => setForm({ ...form, suburb: e.target.value })}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Community</span>
              <input
                className={styles.input}
                placeholder="e.g. Gujarati"
                value={form.community}
                onChange={(e) => setForm({ ...form, community: e.target.value })}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Budget</span>
              <input
                className={styles.input}
                type="number"
                min="0"
                placeholder="Max $ / week"
                value={form.maxRent}
                onChange={(e) => setForm({ ...form, maxRent: e.target.value })}
              />
            </label>

            <button className={styles.searchBtn} type="submit">
              <Search size={16} strokeWidth={2.4} />
              Search
            </button>
          </form>

          <div className={styles.popular}>
            <span className={styles.popularLabel}>Popular:</span>
            {POPULAR_SUBURBS.map((suburb) => (
              <button
                key={suburb}
                type="button"
                className={styles.pill}
                onClick={() => searchSuburb(suburb)}
              >
                {suburb}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.intro}>
        <div className={styles.introInner}>
          <p className={styles.introLede}>
            When you first move to a new city, renting a whole place is not realistic and you
            usually only need one room. Those rooms are out there, but they are hard to find and
            come with almost no information. RoomShare is a simple place to post a spare room, or
            find one, with enough detail to decide.
          </p>

          <div className={styles.steps}>
            <div className={styles.step}>
              <Camera className={styles.stepIcon} size={22} strokeWidth={1.7} />
              <h3 className={styles.stepTitle}>See the room first</h3>
              <p className={styles.stepText}>
                Every listing has photos, the weekly rent, the suburb and the room type. You know
                what you are looking at before you go.
              </p>
            </div>

            <div className={styles.step}>
              <SlidersHorizontal className={styles.stepIcon} size={22} strokeWidth={1.7} />
              <h3 className={styles.stepTitle}>Filter to what suits you</h3>
              <p className={styles.stepText}>
                Search by suburb, budget or community, so you only see rooms that fit how and where
                you want to live.
              </p>
            </div>

            <div className={styles.step}>
              <MessageCircle className={styles.stepIcon} size={22} strokeWidth={1.7} />
              <h3 className={styles.stepTitle}>Message the person</h3>
              <p className={styles.stepText}>
                Ask about a room inside the app. No swapping phone numbers before you are ready.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.results}>
        <div className={styles.resultsHead}>
          <h2 className={styles.resultsTitle}>
            {loading
              ? 'Available rooms'
              : `${listings.length} ${listings.length === 1 ? 'room' : 'rooms'} available`}
          </h2>
          {hasFilters && (
            <button type="button" className={styles.clear} onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {loading && <Spinner label="Loading rooms" />}
        {error && <p className={styles.error}>{error}</p>}

        {!loading && !error && listings.length === 0 && (
          <p className={styles.empty}>No rooms match those filters. Try widening your search.</p>
        )}

        {!loading && (
          <div className={styles.grid}>
            {listings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
