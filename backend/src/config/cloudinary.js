import { v2 as cloudinary } from 'cloudinary';
import { env } from './env.js';

export const cloudinaryReady = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

if (cloudinaryReady) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

/** Upload a buffer (from multer memory storage) to Cloudinary. */
export function uploadBuffer(buffer, { folder = 'misc', resourceType = 'auto', filename } = {}) {
  if (!cloudinaryReady) {
    const err = new Error('File uploads are not configured. Add Cloudinary keys to backend/.env');
    err.status = 503;
    err.expose = true; // safe to show the admin
    return Promise.reject(err);
  }
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.cloudinary.folder}/${folder}`,
        resource_type: resourceType,
        use_filename: Boolean(filename),
        filename_override: filename,
        unique_filename: true,
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });
}

export async function destroyAsset(publicId, resourceType = 'image') {
  if (!cloudinaryReady || !publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {
    /* ignore — asset may already be gone */
  }
}

export { cloudinary };
