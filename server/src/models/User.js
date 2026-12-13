import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^\S+@\S+\.\S+$/ },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['guest', 'host'], default: 'guest' },
  },
  { timestamps: true }
);

export default mongoose.model('User', schema);
