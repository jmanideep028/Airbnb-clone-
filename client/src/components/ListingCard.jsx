import { Link } from 'react-router-dom';
import { imageUrl, rupees } from '../api.js';

export const Rating = ({ listing }) =>
  listing.ratingCount ? <span>★ {listing.ratingAverage} ({listing.ratingCount})</span> : <span>New</span>;

export default function ListingCard({ listing }) {
  return (
    <Link to={`/listings/${listing._id}`} className="card">
      <img src={imageUrl(listing.image)} alt={listing.title} loading="lazy" />
      <div className="row"><strong>{listing.city}, {listing.country}</strong><Rating listing={listing} /></div>
      <div className="muted">{listing.title}</div>
      <div><strong>{rupees(listing.pricePerNight)}</strong> / night</div>
    </Link>
  );
}
