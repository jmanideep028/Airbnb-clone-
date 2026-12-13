import { Router } from 'express';
import Listing from '../models/Listing.js';
import Booking from '../models/Booking.js';
import Review from '../models/Review.js';
import { requireAuth } from '../auth.js';
import { HttpError, today } from '../utils.js';

const router = Router();

// Recomputed from scratch on every change; with no reviews left the listing resets to 0.
export async function recalcListingRating(listingId) {
  const [stats] = await Review.aggregate([
    { $match: { listing: listingId } },
    { $group: { _id: '$listing', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Listing.findByIdAndUpdate(listingId, {
    ratingAverage: stats ? Math.round(stats.average * 10) / 10 : 0,
    ratingCount: stats?.count || 0,
  });
}

router.post('/', requireAuth, async (req, res) => {
  const { listingId, rating, comment } = req.body;
  const listing = await Listing.findById(listingId);
  if (!listing) throw new HttpError(404, 'Listing not found');
  // Only a confirmed stay whose check-out day has arrived qualifies.
  const stayed = await Booking.exists({
    listing: listing._id,
    guest: req.user._id,
    status: 'confirmed',
    checkOut: { $lte: today() },
  });
  if (!stayed) throw new HttpError(403, 'Reviews need a finished stay');
  const review = await Review.create({ listing: listing._id, author: req.user._id, rating, comment });
  await recalcListingRating(listing._id);
  res.status(201).json(review);
});

router.delete('/:id', requireAuth, async (req, res) => {
  const review = await Review.findOne({ _id: req.params.id, author: req.user._id });
  if (!review) throw new HttpError(404, 'Review not found');
  await review.deleteOne();
  await recalcListingRating(review.listing);
  res.status(204).end();
});

export default router;
