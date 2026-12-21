import SiteSettings from '../models/SiteSettings.js';
import { isImageUrl } from '../utils/validation.js';

const adminView = settings => ({
  heroImageUrl: settings?.heroImageUrl || '',
  reviewModeration: settings?.reviewModeration === true,
});

// Public: only what the storefront needs.
export async function getSettings(req, res, next) {
  try {
    const settings = await SiteSettings.findById('homepage');
    res.json({ success: true, settings: { heroImageUrl: settings?.heroImageUrl || '' } });
  } catch (error) { next(error); }
}
export async function getAdminSettings(req, res, next) {
  try {
    res.json({ success: true, settings: adminView(await SiteSettings.findById('homepage')) });
  } catch (error) { next(error); }
}
// Accepts any subset of the settings; at least one must be present.
export async function updateSettings(req, res, next) {
  try {
    const body = req.body || {};
    const update = {};
    if (body.heroImageUrl !== undefined) {
      const value = body.heroImageUrl;
      if (typeof value !== 'string' || (value.trim() !== '' && !isImageUrl(value.trim()))) {
        return res.status(400).json({ success: false, message: 'Enter a valid HTTP or HTTPS image link, or leave it empty to restore the default.' });
      }
      update.heroImageUrl = value.trim();
    }
    if (body.reviewModeration !== undefined) {
      if (typeof body.reviewModeration !== 'boolean') return res.status(400).json({ success: false, message: 'reviewModeration must be true or false.' });
      update.reviewModeration = body.reviewModeration;
    }
    if (Object.keys(update).length === 0) return res.status(400).json({ success: false, message: 'Nothing to update.' });
    const settings = await SiteSettings.findByIdAndUpdate('homepage', { $set: update }, { upsert: true, returnDocument: 'after', runValidators: true });
    res.json({ success: true, settings: adminView(settings) });
  } catch (error) { next(error); }
}
