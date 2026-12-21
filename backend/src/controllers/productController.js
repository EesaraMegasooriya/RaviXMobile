import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { escapeRegex, productInput } from '../utils/validation.js';

export const getPublicProducts = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (typeof req.query.category === 'string' && req.query.category) filter.category = req.query.category;
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const search = escapeRegex(req.query.search.trim().slice(0, 200));
      filter.$or = ['brand', 'name', 'category'].map(key => ({ [key]: { $regex: search, $options: 'i' } }));
    }
    res.json({ success: true, products: await Product.find(filter).sort({ createdAt: -1 }) });
  } catch (error) { next(error); }
};
export const getAdminProducts = async (req, res, next) => {
  try { res.json({ success: true, products: await Product.find().sort({ createdAt: -1 }) }); }
  catch (error) { next(error); }
};
async function validateCategory(input) {
  if (input.category === undefined) return;
  const category = await Category.findOne({ name: { $regex: `^${escapeRegex(input.category)}$`, $options: 'i' } });
  if (!category) throw Object.assign(new Error('Please select a valid category.'), { statusCode: 400 });
  input.category = category.name;
}
export const createProduct = async (req, res, next) => {
  try {
    const input = productInput(req.body || {});
    await validateCategory(input);
    const product = await Product.create(input);
    res.status(201).json({ success: true, message: 'Product added successfully.', product });
  } catch (error) { next(error); }
};
export const updateProduct = async (req, res, next) => {
  try {
    const input = productInput(req.body || {}, true);
    await validateCategory(input);
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
    const mergedPrice = input.price ?? product.price;
    const mergedSalePrice = input.salePrice !== undefined ? input.salePrice : product.salePrice;
    if (mergedSalePrice != null && mergedSalePrice >= mergedPrice) return res.status(400).json({ success: false, message: 'Sale price must be lower than the regular price. Update or remove the discount.' });
    Object.assign(product, input);
    await product.save();
    res.json({ success: true, message: 'Product updated successfully.', product });
  } catch (error) { next(error); }
};
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
    res.json({ success: true, message: 'Product deleted successfully.' });
  } catch (error) { next(error); }
};

export const getPublicProduct = async (req, res, next) => {
  try {
    // A malformed ID is a missing product, not a server error.
    const product = mongoose.isValidObjectId(req.params.id) ? await Product.findOne({ _id: req.params.id, isActive: true }) : null;
    if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
    res.json({ success: true, product });
  } catch (error) { next(error); }
};

// One action applied to many products: show, hide, availability or delete.
const BULK_ACTIONS = ['show', 'hide', 'availability', 'delete'];
export const bulkUpdateProducts = async (req, res, next) => {
  try {
    const { ids, action, availability } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0 || ids.length > 500 || !ids.every(id => typeof id === 'string' && mongoose.isValidObjectId(id))) {
      return res.status(400).json({ success: false, message: 'Select between 1 and 500 products.' });
    }
    if (!BULK_ACTIONS.includes(action)) return res.status(400).json({ success: false, message: 'Unknown bulk action.' });
    const filter = { _id: { $in: [...new Set(ids)] } };
    if (action === 'delete') {
      const result = await Product.deleteMany(filter);
      return res.json({ success: true, message: `${result.deletedCount} product(s) deleted.`, count: result.deletedCount });
    }
    let update;
    if (action === 'availability') {
      if (!['in_stock', 'out_of_stock', 'pre_order'].includes(availability)) return res.status(400).json({ success: false, message: 'Invalid availability.' });
      update = { availability };
    } else {
      update = { isActive: action === 'show' };
    }
    const result = await Product.updateMany(filter, { $set: update }, { runValidators: true });
    res.json({ success: true, message: `${result.modifiedCount} product(s) updated.`, count: result.modifiedCount });
  } catch (error) { next(error); }
};
