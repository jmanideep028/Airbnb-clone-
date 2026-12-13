import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import config from './config.js';
import { HttpError } from './utils.js';

export const uploadDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'uploads');
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(new HttpError(400, 'Only JPG, PNG or WEBP images are allowed')),
}).single('image');

// Cloudinary when configured (resized and compressed), local disk otherwise.
export async function saveImage(file) {
  if (config.cloudinaryUrl) {
    const result = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ folder: 'airbnb-clone' }, (err, res) => (err ? reject(err) : resolve(res)))
        .end(file.buffer);
    });
    return result.secure_url.replace('/upload/', '/upload/f_auto,q_auto,w_1200/');
  }
  const name = randomUUID() + EXT[file.mimetype];
  await fs.writeFile(path.join(uploadDir, name), file.buffer);
  return `/uploads/${name}`;
}
