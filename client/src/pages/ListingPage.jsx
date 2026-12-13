import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DayPicker } from 'react-day-picker';
import { useFetch } from '../useFetch.js';
import { api, imageUrl, rupees, toText, toDate, isoDay } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Rating } from '../components/ListingCard.jsx';
import ListingMap from '../components/ListingMap.jsx';

export default function ListingPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [range, setRange] = useState();
  const [guests, setGuests] = useState(1);
  const [message, setMessage] = useState({});
  const [busy, setBusy] = useState(false);

  const { data, error: loadError, reload: load } = useFetch(`/listings/${id}`);

  if (!data) return <p className={loadError ? 'error' : 'status'}>{loadError || 'Loading…'}</p>;
  const { listing, reviews, bookedNights } = data;
  const isOwner = user?.id === listing.host?._id;

  const checkIn = range?.from && toText(range.from);
  const checkOut = range?.to && toText(range.to);
  const nights = checkOut > checkIn ? Math.round((range.to - range.from) / 86400000) : 0;
  // A booked night can still be a check-out day, so only check-in <= night < check-out counts.
  const hasBookingConflict = nights > 0 && bookedNights.some((n) => n >= checkIn && n < checkOut);

  const selectDate = (_, clicked) => {
    setMessage({});
    const text = toText(clicked);
    // Restart the range after a complete one or when clicking before the start; booked days cannot start a stay.
    if (!range?.from || range.to || clicked <= range.from) {
      if (!bookedNights.includes(text)) setRange({ from: clicked });
      return;
    }
    setRange({ from: range.from, to: clicked });
  };

  const reserve = async () => {
    if (!user) return navigate('/login', { state: { from: `/listings/${id}` } });
    setBusy(true);
    try {
      const booking = await api('/bookings', { method: 'POST', body: { listingId: id, checkIn, checkOut, guests } });
      setMessage({ ok: `Booking confirmed: ${isoDay(booking.checkIn)} to ${isoDay(booking.checkOut)}, total ${rupees(booking.totalPrice)}.` });
      setRange(undefined);
    } catch (e) {
      setMessage({ error: e.message });
    }
    await load();
    setBusy(false);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/reviews', { method: 'POST', body: { listingId: id, ...Object.fromEntries(new FormData(form)) } });
      form.reset();
      setMessage({});
      await load();
    } catch (err) {
      setMessage({ reviewError: err.message });
    }
  };

  const deleteReview = async (reviewId) => {
    try {
      await api(`/reviews/${reviewId}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setMessage({ reviewError: err.message });
    }
  };

  return (
    <article>
      <h1>{listing.title}</h1>
      <p className="muted"><Rating listing={listing} /> · {listing.city}, {listing.country} · {listing.type} · up to {listing.maxGuests} guests · Hosted by {listing.host?.name}</p>
      <img className="hero" src={imageUrl(listing.image)} alt={listing.title} />
      <div className="detail">
        <div>
          <p>{listing.description}</p>
          <h2>Location</h2>
          <ListingMap listings={[listing]} />

          <h2>Reviews</h2>
          {!reviews.length && <p className="muted">No reviews yet.</p>}
          {reviews.map((r) => (
            <div className="box" key={r._id}>
              <strong>{r.author?.name}</strong> · {'★'.repeat(r.rating)}
              <p>{r.comment}</p>
              {user?.id === r.author?._id && <button onClick={() => deleteReview(r._id)}>Delete</button>}
            </div>
          ))}
          {user && !isOwner && (
            <form className="stack" onSubmit={submitReview}>
              <h3>Review your stay</h3>
              <label>Rating<select name="rating" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</select></label>
              <label>Comment<textarea name="comment" required maxLength="1000" /></label>
              <button className="primary">Post review</button>
              {message.reviewError && <p className="error">{message.reviewError}</p>}
            </form>
          )}
        </div>

        <aside className="box booking">
          <h2>{rupees(listing.pricePerNight)} <small>/ night</small></h2>
          {isOwner ? (
            <Link to={`/dashboard/edit/${id}`}>Edit your listing</Link>
          ) : (
            <>
              <DayPicker
                mode="range"
                selected={range}
                onSelect={selectDate}
                disabled={[{ before: toDate(toText(new Date())) }]}
                modifiers={{ booked: bookedNights.map(toDate) }}
                modifiersClassNames={{ booked: 'booked' }}
              />
              <p className="muted">Crossed-out dates are already booked.</p>
              <label>Guests<input type="number" min="1" max={listing.maxGuests} value={guests} onChange={(e) => setGuests(Number(e.target.value))} /></label>
              {nights > 0 && !hasBookingConflict && <p>{checkIn} → {checkOut}<br />{nights} night(s) · <strong>{rupees(nights * listing.pricePerNight)}</strong></p>}
              {hasBookingConflict && <p className="error">Your range includes booked dates.</p>}
              <button className="primary" disabled={busy || !nights || hasBookingConflict} onClick={reserve}>
                {user ? 'Reserve' : 'Log in to reserve'}
              </button>
            </>
          )}
          {message.ok && <p className="success">{message.ok} <Link to="/trips">View trips</Link></p>}
          {message.error && <p className="error">{message.error}</p>}
        </aside>
      </div>
    </article>
  );
}
