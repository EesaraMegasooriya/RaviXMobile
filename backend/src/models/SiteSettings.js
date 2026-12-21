import mongoose from 'mongoose';
import { isImageUrl } from '../utils/validation.js';

const schema = new mongoose.Schema({
  _id: { type: String, default: 'homepage' },
  heroImageUrl: { type: String, default: '', trim: true, validate: value => value === '' || isImageUrl(value) },
  // When on, new customer reviews wait for admin approval before going public.
  reviewModeration: { type: Boolean, default: false },
}, { timestamps: true });
export default mongoose.model('SiteSettings', schema);
