import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import config from './config.js';
import User from './models/User.js';
import Listing from './models/Listing.js';
import Booking from './models/Booking.js';
import BookedNight from './models/BookedNight.js';
import Review from './models/Review.js';
import { recalcListingRating } from './routes/reviews.js';
import { nightsBetween, today } from './utils.js';

if (config.production && !process.argv.includes('--force')) {
  console.error('Seeding deletes all data. In production run: npm run seed -- --force');
  process.exit(1);
}

await mongoose.connect(config.mongoUri);
await Promise.all([User, Listing, Booking, BookedNight, Review].map(async (m) => { await m.deleteMany({}); await m.init(); }));

const passwordHash = await bcrypt.hash('password123', 10);
const [host, guest] = await User.create([
  { name: 'Demo Host', email: 'host@example.com', role: 'host', passwordHash },
  { name: 'Demo Guest', email: 'guest@example.com', role: 'guest', passwordHash },
]);

const rows = [
  ['Lake-view apartment', 'Apartment', 'Hyderabad', 3200, 4, 17.4239, 78.4738, 'apartment'],
  ['Beachside villa', 'Villa', 'Goa', 8500, 8, 15.5553, 73.7517, 'villa'],
  ['Pine wood cabin', 'Cabin', 'Manali', 4200, 4, 32.2432, 77.1892, 'cabin'],
  ['Heritage haveli stay', 'House', 'Jaipur', 3900, 6, 26.9124, 75.7873, 'house'],
  ['Tea garden cottage', 'Cottage', 'Munnar', 2800, 3, 10.0889, 77.0595, 'cabin'],
  ['Coffee estate farm stay', 'Farm stay', 'Coorg', 3600, 5, 12.4244, 75.7382, 'house'],
  ['Sea-facing studio', 'Apartment', 'Mumbai', 4800, 2, 19.0760, 72.8777, 'apartment'],
  ['Hillside family home', 'House', 'Ooty', 3400, 6, 11.4102, 76.6950, 'house'],
];
const listings = await Listing.create(
  rows.map(([title, type, city, pricePerNight, maxGuests, lat, lng, image]) => ({
    host: host._id, title, type, city, country: 'India', pricePerNight, maxGuests,
    location: { lat, lng }, image: `/images/${image}.svg`,
    description: `A comfortable ${type.toLowerCase()} in ${city} with fast Wi-Fi, a kitchen and easy access to local sights.`,
  }))
);

// Two finished stays, so the demo guest can try reviews straight away.
const daysFromToday = (n) => new Date(today().getTime() + n * 86400000);
for (const listing of listings.slice(0, 2)) {
  const checkIn = daysFromToday(-10);
  const checkOut = daysFromToday(-7);
  const booking = await Booking.create({ listing: listing._id, guest: guest._id, checkIn, checkOut, guests: 2, totalPrice: 3 * listing.pricePerNight });
  await BookedNight.insertMany(nightsBetween(checkIn, checkOut).map((night) => ({ listing: listing._id, booking: booking._id, night })));
}
await Review.create({ listing: listings[1]._id, author: guest._id, rating: 5, comment: 'Clean, quiet and close to the beach.' });
await recalcListingRating(listings[1]._id);

console.log(`Seeded ${listings.length} listings.\nHost:  host@example.com / password123\nGuest: guest@example.com / password123`);
await mongoose.disconnect();
