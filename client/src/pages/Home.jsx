import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, TYPES, toText } from '../api.js';
import ListingCard from '../components/ListingCard.jsx';
import ListingMap from '../components/ListingMap.jsx';

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [state, setState] = useState({ loading: true, listings: [], error: '' });
  const [showMap, setShowMap] = useState(false);
  const [checkIn, setCheckIn] = useState(params.get('checkIn') || '');
  const query = params.toString();

  useEffect(() => {
    let current = true;
    setState((s) => ({ ...s, loading: true, error: '' }));
    api(`/listings?${query}`)
      .then((listings) => current && setState({ loading: false, listings, error: '' }))
      .catch((e) => current && setState({ loading: false, listings: [], error: e.message }));
    return () => { current = false; };
  }, [query]);

  const applyFilters = (e) => {
    e.preventDefault();
    setParams(Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v)));
  };
  const field = (name) => ({ name, defaultValue: params.get(name) || '' });

  return (
    <>
      <form className="filters" onSubmit={applyFilters} key={query}>
        <label>Where<input {...field('q')} placeholder="City or title" /></label>
        <label>Check-in<input type="date" name="checkIn" min={toText(new Date())} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></label>
        <label>Check-out<input type="date" {...field('checkOut')} min={checkIn} required={!!checkIn} /></label>
        <label>Guests<input type="number" min="1" {...field('guests')} /></label>
        <label>Type<select {...field('type')}><option value="">Any</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label>Min ₹<input type="number" min="0" {...field('minPrice')} /></label>
        <label>Max ₹<input type="number" min="0" {...field('maxPrice')} /></label>
        <label>Sort
          <select {...field('sort')}>
            <option value="">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </label>
        <button className="primary">Search</button>
        <button type="button" onClick={() => { setCheckIn(''); setParams({}); }}>Clear</button>
      </form>

      <button onClick={() => setShowMap(!showMap)}>{showMap ? 'Hide map' : 'Show map'}</button>
      {showMap && <ListingMap listings={state.listings} />}

      {state.loading && <p className="status">Loading stays…</p>}
      {state.error && <p className="error">{state.error}</p>}
      {!state.loading && !state.error && !state.listings.length && <p className="status">No stays match your search. Try different filters.</p>}
      {!state.loading && <div className="grid">{state.listings.map((l) => <ListingCard key={l._id} listing={l} />)}</div>}
    </>
  );
}
