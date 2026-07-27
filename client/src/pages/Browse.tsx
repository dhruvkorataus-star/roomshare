import { useEffect, useState, type FormEvent } from 'react';
import { Camera, MessageSquare, Search, Users } from 'lucide-react';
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
            Find a room.
            <br />
            Feel at <span className={styles.accent}>home.</span>
          </h1>
          <p className={styles.sub}>
            Rooms shared by people already living here — with the details you actually need
            before you travel across the city to inspect.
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
            Renting a whole place is out of reach when you have just arrived and only need a
            single room. RoomShare is where people already living here list a spare room — with
            real photos and real details — and where newcomers can find one and settle in.
          </p>

          <div className={styles.steps}>
            <div className={styles.step}>
              <span className={styles.stepIcon}>
                <Camera size={18} strokeWidth={2} />
              </span>
              <h3 className={styles.stepTitle}>See it before you go</h3>
              <p className={styles.stepText}>
                Photos, weekly rent, suburb and room type on every listing — so you know what you
                are travelling to inspect.
              </p>
            </div>

            <div className={styles.step}>
              <span className={styles.stepIcon}>
                <Users size={18} strokeWidth={2} />
              </span>
              <h3 className={styles.stepTitle}>Filter for your fit</h3>
              <p className={styles.stepText}>
                Narrow by suburb, budget and community, so you can share a home with people you
                will actually get along with.
              </p>
            </div>

            <div className={styles.step}>
              <span className={styles.stepIcon}>
                <MessageSquare size={18} strokeWidth={2} />
              </span>
              <h3 className={styles.stepTitle}>Message the host</h3>
              <p className={styles.stepText}>
                Ask your questions directly through the app — no swapping numbers before you are
                ready.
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
