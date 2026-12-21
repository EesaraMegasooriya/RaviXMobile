import mongoose from 'mongoose';
import Review, { PUBLIC_REVIEW_FILTER, REVIEW_STATUSES } from '../models/Review.js';
import SiteSettings from '../models/SiteSettings.js';

const PAGE_SIZE = 12;
const pageOf = value => Math.max(1, Math.min(10000, Number.parseInt(value, 10) || 1));
const notFound = res => res.status(404).json({ success: false, message: 'Review not found.' });

export async function getReviews(req, res, next) {
  try {
    const page = pageOf(req.query.page);
    const [reviews, total, [summary] = []] = await Promise.all([
      Review.find(PUBLIC_REVIEW_FILTER).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
      Review.countDocuments(PUBLIC_REVIEW_FILTER),
      Review.aggregate([{ $match: PUBLIC_REVIEW_FILTER }, { $group: { _id: null, average: { $avg: '$rating' } } }]),
    ]);
    const average = summary?.average ? Math.round(summary.average * 10) / 10 : 0;
    res.json({ success: true, reviews, total, average, page, pages: Math.ceil(total / PAGE_SIZE) });
  } catch (error) { next(error); }
}
export async function createReview(req, res, next) {
  try {
    const { name, rating, comment } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 80 || typeof comment !== 'string' || comment.trim().length < 3 || comment.trim().length > 1000 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Enter your name (up to 80 characters), a rating from 1 to 5, and a review of 3–1000 characters.' });
    }
    const settings = await SiteSettings.findById('homepage');
    const status = settings?.reviewModeration === true ? 'pending' : 'approved';
    const review = await Review.create({ name: name.trim(), rating, comment: comment.trim(), status });
    res.status(201).json({ success: true, review });
  } catch (error) { next(error); }
}
export async function deleteReview(req, res, next) {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
    res.json({ success: true, message: 'Review deleted.' });
  } catch (error) { next(error); }
}

export async function replyToReview(req, res, next) {
  try {
    const reply = req.body?.reply;
    if (typeof reply !== 'string' || !reply.trim() || reply.trim().length > 2000) return res.status(400).json({ success: false, message: 'Enter a reply of 1–2000 characters.' });
    const review = await Review.findByIdAndUpdate(req.params.id, { $set: { reply: reply.trim(), repliedAt: new Date() } }, { returnDocument: 'after', runValidators: true });
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
    res.json({ success: true, review });
  } catch (error) { next(error); }
}
export async function deleteReviewReply(req, res, next) {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { $set: { reply: '', repliedAt: null } }, { returnDocument: 'after', runValidators: true });
    if (!review) return res.status(404).json({ success: false, message: 'Review not found.' });
    res.json({ success: true, review });
  } catch (error) { next(error); }
}

// Admin list: every status, filterable, with per-status counts for the tabs.
export async function getAdminReviews(req, res, next) {
  try {
    const page = pageOf(req.query.page);
    const status = REVIEW_STATUSES.includes(req.query.status) ? req.query.status : 'all';
    const filter = status === 'all' ? {} : status === 'approved' ? PUBLIC_REVIEW_FILTER : { status };
    const [reviews, total, grouped, [summary] = []] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
      Review.countDocuments(filter),
      Review.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Review.aggregate([{ $match: PUBLIC_REVIEW_FILTER }, { $group: { _id: null, average: { $avg: '$rating' } } }]),
    ]);
    const counts = { all: 0, approved: 0, pending: 0, hidden: 0 };
    for (const { _id, count } of grouped) {
      counts.all += count;
      counts[_id === 'pending' || _id === 'hidden' ? _id : 'approved'] += count;
    }
    const average = summary?.average ? Math.round(summary.average * 10) / 10 : 0;
    res.json({ success: true, reviews, total, page, pages: Math.ceil(total / PAGE_SIZE), status, counts, average });
  } catch (error) { next(error); }
}
export async function setReviewStatus(req, res, next) {
  try {
    const status = req.body?.status;
    if (!REVIEW_STATUSES.includes(status)) return res.status(400).json({ success: false, message: 'Status must be approved, pending or hidden.' });
    if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);
    const review = await Review.findByIdAndUpdate(req.params.id, { $set: { status } }, { returnDocument: 'after', runValidators: true });
    if (!review) return notFound(res);
    res.json({ success: true, review });
  } catch (error) { next(error); }
}
