import { Router } from 'express';
import Listing, { TYPES } from '../models/Listing.js';
import Booking from '../models/Booking.js';
import BookedNight from '../models/BookedNight.js';
import Review from '../models/Review.js';
import { requireAuth, requireHost } from '../auth.js';
import { imageUpload, saveImage } from '../upload.js';
import { HttpError, escapeRegex, validateStay, today } from '../utils.js';

const router = Router();

router.get('/', async (req, res) => {
  const { q, type, minPrice, maxPrice, guests, checkIn, checkOut, sort } = req.query;
  const filter = {};
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { city: rx }, { country: rx }];
  }
  if (TYPES.includes(type)) filter.type = type;
  if (Number(minPrice) > 0) filter.pricePerNight = { $gte: Number(minPrice) };
  if (Number(maxPrice) > 0) filter.pricePerNight = { ...filter.pricePerNight, $lte: Number(maxPrice) };
  if (Number(guests) > 0) filter.maxGuests = { $gte: Number(guests) };
  if (checkIn && checkOut) {
    const { nights } = validateStay(checkIn, checkOut);
    filter._id = { $nin: await BookedNight.distinct('listing', { night: { $in: nights } }) };
  }
  const order = {
    price_asc: { pricePerNight: 1 },
    price_desc: { pricePerNight: -1 },
    rating: { ratingAverage: -1, ratingCount: -1 },
  }[sort] || { createdAt: -1 };
  res.json(await Listing.find(filter).sort(order).limit(100));
});

router.get('/mine', requireAuth, requireHost, async (req, res) => {
  const listings = await Listing.find({ host: req.user._id }).sort({ createdAt: -1 });
  const bookings = await Booking.find({ listing: { $in: listings.map((l) => l._id) } })
    .populate('guest', 'name email')
    .populate('listing', 'title')
    .sort({ checkIn: -1 });
  res.json({ listings, bookings });
});

router.get('/:id', async (req, res) => {
  const listing = await Listing.findById(req.params.id).populate('host', 'name');
  if (!listing) throw new HttpError(404, 'Listing not found');
  const [reviews, nights] = await Promise.all([
    Review.find({ listing: listing._id }).populate('author', 'name').sort({ createdAt: -1 }),
    BookedNight.find({ listing: listing._id, night: { $gte: today() } }),
  ]);
  res.json({ listing, reviews, bookedNights: nights.map((n) => n.night.toISOString().slice(0, 10)) });
});

// Only whitelisted fields are copied, so a request cannot set host or ratings.
function pickListingFields(body) {
  const data = {};
  for (const key of ['title', 'description', 'type', 'city', 'country', 'pricePerNight', 'maxGuests']) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (body.lat !== undefined && body.lng !== undefined) data.location = { lat: body.lat, lng: body.lng };
  return data;
}

async function findOwnedListing(req) {
  const listing = await Listing.findById(req.params.id);
  if (!listing) throw new HttpError(404, 'Listing not found');
  if (!listing.host.equals(req.user._id)) throw new HttpError(403, 'Not your listing');
  return listing;
}

router.post('/', requireAuth, requireHost, imageUpload, async (req, res) => {
  const listing = new Listing({ ...pickListingFields(req.body), host: req.user._id });
  await listing.validate();
  if (req.file) listing.image = await saveImage(req.file);
  res.status(201).json(await listing.save());
});

router.put('/:id', requireAuth, requireHost, imageUpload, async (req, res) => {
  const listing = await findOwnedListing(req);
  listing.set(pickListingFields(req.body));
  await listing.validate();
  if (req.file) listing.image = await saveImage(req.file);
  res.json(await listing.save());
});

router.delete('/:id', requireAuth, requireHost, async (req, res) => {
  const listing = await findOwnedListing(req);
  const upcoming = await Booking.exists({ listing: listing._id, status: 'confirmed', checkOut: { $gt: today() } });
  if (upcoming) throw new HttpError(409, 'Upcoming bookings exist, cannot delete');
  await Promise.all([
    Review.deleteMany({ listing: listing._id }),
    Booking.deleteMany({ listing: listing._id }),
    BookedNight.deleteMany({ listing: listing._id }),
    listing.deleteOne(),
  ]);
  res.status(204).end();
});

export default router;
