import jwt from 'jsonwebtoken';
import config from './config.js';
import User from './models/User.js';
import { HttpError } from './utils.js';

export const signToken = (user) => jwt.sign({ id: user._id }, config.jwtSecret, { expiresIn: '7d' });

export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Please log in');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new HttpError(401, 'Session expired');
  }
  req.user = await User.findById(payload.id);
  if (!req.user) throw new HttpError(401, 'Account not found');
  next();
}

export function requireHost(req, res, next) {
  if (req.user.role !== 'host') throw new HttpError(403, 'Hosts only');
  next();
}
