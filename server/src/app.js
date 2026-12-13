import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import config from './config.js';
import { uploadDir } from './upload.js';
import auth from './routes/auth.js';
import listings from './routes/listings.js';
import bookings from './routes/bookings.js';
import reviews from './routes/reviews.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, referrerPolicy: { policy: 'strict-origin-when-cross-origin' } }));
app.use(compression());
app.use(cors({ origin: config.clientUrl }));
app.use(express.json({ limit: '100kb' }));
app.use((req, res, next) => { req.body ??= {}; next(); });
app.use('/uploads', express.static(uploadDir, { maxAge: '7d' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', auth);
app.use('/api/listings', listings);
app.use('/api/bookings', bookings);
app.use('/api/reviews', reviews);
app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

// Serve the built React app from the same process when it exists.
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { maxAge: '1h' }));
  app.use((req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  if (err.name === 'ValidationError') status = 400;
  if (err.name === 'CastError') [status, message] = [400, 'Invalid value or id'];
  if (err.name === 'MulterError') status = 400;
  if (err.code === 11000) [status, message] = [409, 'That record already exists (email taken or already reviewed)'];
  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong';
  }
  res.status(status).json({ message });
});

export default app;
