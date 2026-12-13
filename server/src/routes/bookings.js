import { Router } from 'express';
import Listing from '../models/Listing.js';
import Booking from '../models/Booking.js';
import BookedNight from '../models/BookedNight.js';
import { requireAuth } from '../auth.js';
import { HttpError, validateStay, today } from '../utils.js';

const router = Router();
router.use(requireAuth);

router.get('/mine', async (req, res) => {
  res.json(await Booking.find({ guest: req.user._id }).populate('listing', 'title city image').sort({ checkIn: -1 }));
});

router.post('/', async (req, res) => {
  const { listingId, checkIn, checkOut, guests } = req.body;
  const stay = validateStay(checkIn, checkOut);
  const listing = await Listing.findById(listingId);
  if (!listing) throw new HttpError(404, 'Listing not found');
  if (listing.host.equals(req.user._id)) throw new HttpError(403, 'That is your own listing');
  const count = Number(guests);
  if (!Number.isInteger(count) || count < 1 || count > listing.maxGuests) {
    throw new HttpError(400, `Guests must be between 1 and ${listing.maxGuests}`);
  }

  const booking = new Booking({
    listing: listing._id,
    guest: req.user._id,
    checkIn: stay.checkIn,
    checkOut: stay.checkOut,
    guests: count,
    totalPrice: stay.nights.length * listing.pricePerNight, // price is always computed on the server
  });

  // Claim the nights first. If any is taken, release the ones we got and reject.
  try {
    await BookedNight.insertMany(stay.nights.map((night) => ({ listing: listing._id, booking: booking._id, night })));
    await booking.save();
  } catch (err) {
    await BookedNight.deleteMany({ booking: booking._id });
    if (err.code === 11000 || err.writeErrors?.some((e) => e.code === 11000)) {
      throw new HttpError(409, 'Those dates are already booked');
    }
    throw err;
  }
  res.status(201).json(booking);
});

router.patch('/:id/cancel', async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, guest: req.user._id });
  if (!booking) throw new HttpError(404, 'Booking not found');
  if (booking.status === 'cancelled') throw new HttpError(409, 'Already cancelled');
  if (booking.checkIn <= today()) throw new HttpError(409, 'Stay already started');
  booking.status = 'cancelled';
  await booking.save();
  await BookedNight.deleteMany({ booking: booking._id });
  res.json(booking);
});

export default router;
