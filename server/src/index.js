import mongoose from 'mongoose';
import app from './app.js';
import config from './config.js';

try {
  await mongoose.connect(config.mongoUri);
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  app.listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));
} catch (err) {
  console.error('Could not connect to MongoDB:', err.message);
  process.exit(1);
}
