import 'dotenv/config';

const production = process.env.NODE_ENV === 'production';
if (production && (!process.env.JWT_SECRET || !process.env.MONGO_URI)) {
  throw new Error('JWT_SECRET and MONGO_URI must be set in production');
}

export default {
  production,
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/airbnb_clone',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  cloudinaryUrl: process.env.CLOUDINARY_URL,
};
