import mongoose from 'mongoose';

// One document per booked night. The unique index makes double-booking impossible,
// even when two requests arrive at the same moment.
const schema = new mongoose.Schema({
  listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  night: { type: Date, required: true },
});
schema.index({ listing: 1, night: 1 }, { unique: true });

export default mongoose.model('BookedNight', schema);
