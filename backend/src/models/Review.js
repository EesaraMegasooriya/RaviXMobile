import mongoose from 'mongoose';

export const REVIEW_STATUSES = ['approved', 'pending', 'hidden'];
// Only approved reviews are public. Reviews saved before moderation existed
// have no status and count as approved, so filter with this, not { status: 'approved' }.
export const PUBLIC_REVIEW_FILTER = { status: { $nin: ['pending', 'hidden'] } };

const reviewSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  reply: { type: String, trim: true, maxlength: 2000, default: "" },
  repliedAt: { type: Date, default: null },
  comment: { type: String, required: true, trim: true, minlength: 3, maxlength: 1000 },
  status: { type: String, enum: REVIEW_STATUSES, default: 'approved' },
}, { timestamps: true });
reviewSchema.index({ createdAt: -1, _id: -1 });
reviewSchema.index({ status: 1, createdAt: -1 });
export default mongoose.model('Review', reviewSchema);
