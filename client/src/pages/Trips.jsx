import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../useFetch.js';
import { api, rupees, isoDay, toText, imageUrl } from '../api.js';

export default function Trips() {
  const { data: bookings, error: loadError, reload } = useFetch('/bookings/mine');
  const [error, setError] = useState('');

  const cancel = (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    api(`/bookings/${id}/cancel`, { method: 'PATCH' }).then(reload).catch((e) => setError(e.message));
  };

  if (!bookings) return <p className={loadError ? 'error' : 'status'}>{loadError || 'Loading…'}</p>;
  return (
    <>
      <h1>My trips</h1>
      {error && <p className="error">{error}</p>}
      {!bookings.length && <p>No trips yet. <Link to="/">Find a stay</Link></p>}
      {bookings.map((b) => (
        <div className="box trip" key={b._id}>
          {b.listing && <img src={imageUrl(b.listing.image)} alt="" />}
          <div>
            {b.listing ? <Link to={`/listings/${b.listing._id}`}><strong>{b.listing.title}</strong></Link> : <strong>Removed listing</strong>}
            <p>{isoDay(b.checkIn)} → {isoDay(b.checkOut)} · {b.guests} guest(s) · {rupees(b.totalPrice)}</p>
            <span className={`tag ${b.status}`}>{b.status}</span>{' '}
            {b.status === 'confirmed' && isoDay(b.checkIn) > toText(new Date()) && <button onClick={() => cancel(b._id)}>Cancel</button>}
          </div>
        </div>
      ))}
    </>
  );
}
