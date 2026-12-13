import mongoose from 'mongoose';

export const TYPES = ['Apartment', 'House', 'Villa', 'Cabin', 'Cottage', 'Farm stay'];

const schema = new mongoose.Schema(
  {
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, maxlength: 2000 },
    type: { type: String, enum: TYPES, required: true },
    city: { type: String, required: true, trim: true },
    country: { type: String, required: true, trim: true },
    pricePerNight: { type: Number, required: true, min: 1 },
    maxGuests: { type: Number, required: true, min: 1, max: 20 },
    image: { type: String, default: '/images/house.svg' },
    location: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lng: { type: Number, required: true, min: -180, max: 180 },
    },
    ratingAverage: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Listing', schema);
