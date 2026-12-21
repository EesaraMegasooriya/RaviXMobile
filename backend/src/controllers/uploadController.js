import crypto from 'node:crypto';
import { isImageUrl } from '../utils/validation.js';

// Images are stored on Cloudinary, so they use no space on this server.
// The API secret never leaves the backend: each upload is signed here.
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const UPLOAD_FOLDER = 'ravixmobile';
const DATA_URL = /^data:image\/(png|jpe?g|webp|gif);base64,/;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

const fail = (res, status, message) => res.status(status).json({ success: false, message });

export function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

// https://cloudinary.com/documentation/authentication_signatures
// Sort the signed parameters, join as key=value with "&", append the secret, SHA-1.
// SHA-1 and plain code-unit sorting are what Cloudinary's scheme requires.
export function signParams(params, apiSecret) {
  const payload = Object.keys(params).sort().map(key => `${key}=${params[key]}`).join('&');
  return crypto.createHash('sha1').update(payload + apiSecret).digest('hex');
}

export async function uploadImage(req, res, next) {
  try {
    const config = cloudinaryConfig();
    if (!config) return fail(res, 503, 'Image uploads are not configured.');

    const { image } = req.body || {};
    const prefix = typeof image === 'string' ? image.match(DATA_URL) : null;
    if (!prefix) return fail(res, 400, 'Choose a PNG, JPG, WEBP or GIF image.');
    const base64 = image.slice(prefix[0].length).replace(/\s/g, '');
    if (!BASE64.test(base64)) return fail(res, 400, 'The image data is invalid.');
    if (Buffer.byteLength(base64, 'base64') > MAX_IMAGE_BYTES) return fail(res, 413, 'Images must be 8 MB or smaller.');

    const signed = { folder: UPLOAD_FOLDER, timestamp: Math.floor(Date.now() / 1000) };
    const form = new FormData();
    form.set('file', `${prefix[0]}${base64}`);
    form.set('api_key', config.apiKey);
    for (const [key, value] of Object.entries(signed)) form.set(key, String(value));
    form.set('signature', signParams(signed, config.apiSecret));

    let response;
    let data;
    try {
      response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/upload`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(30000),
      });
      data = await response.json().catch(() => null);
    } catch {
      return fail(res, 502, 'The image host is not responding. Please try again.');
    }
    const url = data?.secure_url;
    if (!response.ok || !isImageUrl(url)) {
      const reason = typeof data?.error?.message === 'string' ? data.error.message.slice(0, 200) : '';
      console.error('Cloudinary upload failed:', response.status, reason);
      return fail(res, 502, reason ? `The image host rejected the upload: ${reason}` : 'The image host rejected the upload. Please try another image.');
    }
    res.status(201).json({ success: true, url, publicId: data.public_id });
  } catch (error) { next(error); }
}
