import { useEffect } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { rupees } from '../api.js';

function FitBounds({ points }) {
  const map = useMap();
  const key = points.map((p) => p.join()).join('|');
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], 12);
    else if (points.length) map.fitBounds(points, { padding: [30, 30] });
  }, [key]);
  return null;
}

function LocationPicker({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.wrap()) });
  return null;
}

export default function ListingMap({ listings = [], pick, onPick }) {
  const points = pick ? [[pick.lat, pick.lng]] : listings.map((l) => [l.location.lat, l.location.lng]);
  return (
    <MapContainer center={[21, 79]} zoom={4} className="map" scrollWheelZoom={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {!onPick && <FitBounds points={points} />}
      {onPick && <LocationPicker onPick={onPick} />}
      {pick && <CircleMarker center={[pick.lat, pick.lng]} radius={10} />}
      {listings.map((l) => (
        <CircleMarker key={l._id} center={[l.location.lat, l.location.lng]} radius={9} pathOptions={{ color: '#d6336c' }}>
          <Popup>
            <Link to={`/listings/${l._id}`}>{l.title}</Link><br />{rupees(l.pricePerNight)} / night
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
