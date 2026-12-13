import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, TYPES } from '../api.js';
import ListingMap from '../components/ListingMap.jsx';

export default function ListingForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [listing, setListing] = useState(id ? null : {});
  const [pick, setPick] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setPick(null);
    if (!id) return setListing({});
    api(`/listings/${id}`)
      .then((d) => { setListing(d.listing); setPick(d.listing.location); })
      .catch((e) => setError(e.message));
  }, [id]);

  const save = async (e) => {
    e.preventDefault();
    if (!pick) return setError('Click the map to set the location');
    const form = new FormData(e.target);
    if (!form.get('image')?.size) form.delete('image');
    form.set('lat', pick.lat);
    form.set('lng', pick.lng);
    setBusy(true);
    try {
      await api(id ? `/listings/${id}` : '/listings', { method: id ? 'PUT' : 'POST', body: form });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (!listing) return <p className={error ? 'error' : 'status'}>{error || 'Loading…'}</p>;
  const field = (name) => ({ name, defaultValue: listing[name] ?? '', required: true });

  return (
    <form className="stack narrow" onSubmit={save} key={id || 'new'}>
      <h1>{id ? 'Edit listing' : 'New listing'}</h1>
      <label>Title<input {...field('title')} maxLength="100" /></label>
      <label>Description<textarea {...field('description')} rows="4" maxLength="2000" /></label>
      <label>Type<select {...field('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label>City<input {...field('city')} /></label>
      <label>Country<input {...field('country')} /></label>
      <label>Price per night (₹)<input type="number" min="1" {...field('pricePerNight')} /></label>
      <label>Maximum guests<input type="number" min="1" max="20" {...field('maxGuests')} /></label>
      <label>Photo (JPG, PNG or WEBP, up to 3 MB)<input type="file" name="image" accept="image/jpeg,image/png,image/webp" /></label>
      <p>Location: click the map {pick && `(${pick.lat.toFixed(4)}, ${pick.lng.toFixed(4)})`}</p>
      <ListingMap pick={pick} onPick={setPick} />
      {error && <p className="error">{error}</p>}
      <button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save listing'}</button>
    </form>
  );
}
