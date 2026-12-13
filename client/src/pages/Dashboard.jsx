import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../useFetch.js';
import { api, rupees, isoDay } from '../api.js';

export default function Dashboard() {
  const { data, error: loadError, reload } = useFetch('/listings/mine');
  const [error, setError] = useState('');

  const deleteListing = (id) => {
    if (!window.confirm('Delete this listing?')) return;
    setError('');
    api(`/listings/${id}`, { method: 'DELETE' }).then(reload).catch((e) => setError(e.message));
  };

  if (!data) return <p className={loadError ? 'error' : 'status'}>{loadError || 'Loading…'}</p>;
  const confirmed = data.bookings.filter((b) => b.status === 'confirmed');

  return (
    <>
      <div className="row"><h1>Host dashboard</h1><Link to="/dashboard/new" className="button primary">+ New listing</Link></div>
      <div className="stats">
        <div className="box"><strong>{data.listings.length}</strong>Listings</div>
        <div className="box"><strong>{confirmed.length}</strong>Confirmed bookings</div>
        <div className="box"><strong>{rupees(confirmed.reduce((sum, b) => sum + b.totalPrice, 0))}</strong>Booking value</div>
      </div>
      {error && <p className="error">{error}</p>}
      <h2>Your listings</h2>
      {!data.listings.length && <p className="muted">You have no listings yet.</p>}
      {data.listings.map((l) => (
        <div className="box row" key={l._id}>
          <Link to={`/listings/${l._id}`}>{l.title} · {l.city} · {rupees(l.pricePerNight)}</Link>
          <span><Link to={`/dashboard/edit/${l._id}`} className="button">Edit</Link> <button onClick={() => deleteListing(l._id)}>Delete</button></span>
        </div>
      ))}
      <h2>Bookings</h2>
      <div className="scroll">
        <table>
          <thead><tr><th>Listing</th><th>Guest</th><th>Dates</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>
            {data.bookings.map((b) => (
              <tr key={b._id}>
                <td>{b.listing?.title}</td><td>{b.guest?.name}</td><td>{isoDay(b.checkIn)} → {isoDay(b.checkOut)}</td>
                <td>{rupees(b.totalPrice)}</td><td><span className={`tag ${b.status}`}>{b.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
