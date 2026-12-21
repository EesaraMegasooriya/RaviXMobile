import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import Review, { PUBLIC_REVIEW_FILTER } from '../src/models/Review.js';
import SiteSettings from '../src/models/SiteSettings.js';
import Category from '../src/models/Category.js';
import Product from '../src/models/Product.js';

const ID = '507f1f77bcf86cd799439011';
const OTHER = '507f1f77bcf86cd799439012';

async function startServer(t) {
  const oldSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'admin-test-secret';
  t.after(() => { if (oldSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = oldSecret; });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const token = jwt.sign({ role: 'admin' }, process.env.JWT_SECRET);
  return (path, method = 'GET', body, auth = true) => fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

test('review moderation: new reviews wait for approval only when the setting is on', async t => {
  let settings = { reviewModeration: false };
  const created = [];
  t.mock.method(SiteSettings, 'findById', async () => settings);
  t.mock.method(Review, 'create', async input => { created.push(input); return { ...input, _id: ID }; });
  const request = await startServer(t);
  const review = { name: 'Ana', rating: 5, comment: 'Great service' };
  assert.equal((await (await request('/reviews', 'POST', review, false)).json()).review.status, 'approved');
  settings = { reviewModeration: true };
  assert.equal((await (await request('/reviews', 'POST', review, false)).json()).review.status, 'pending');
  assert.deepEqual(created.map(r => r.status), ['approved', 'pending']);
});

test('public review list and average only include approved reviews, including legacy ones without a status', async t => {
  const filters = [];
  t.mock.method(Review, 'find', filter => { filters.push(filter); return { sort() { return this; }, skip() { return this; }, limit: async () => [] }; });
  t.mock.method(Review, 'countDocuments', async filter => { filters.push(filter); return 0; });
  t.mock.method(Review, 'aggregate', async pipeline => { filters.push(pipeline[0].$match); return []; });
  const request = await startServer(t);
  assert.equal((await request('/reviews', 'GET', undefined, false)).status, 200);
  assert.equal(filters.length, 3);
  for (const filter of filters) assert.deepEqual(filter, PUBLIC_REVIEW_FILTER);
  assert.deepEqual(PUBLIC_REVIEW_FILTER, { status: { $nin: ['pending', 'hidden'] } });
});

test('admin review list returns counts per status and admins can change a review status', async t => {
  t.mock.method(Review, 'find', () => ({ sort() { return this; }, skip() { return this; }, limit: async () => [{ _id: ID, status: 'pending' }] }));
  t.mock.method(Review, 'countDocuments', async () => 1);
  t.mock.method(Review, 'aggregate', async pipeline => pipeline[0].$group
    ? [{ _id: 'pending', count: 2 }, { _id: 'approved', count: 3 }, { _id: null, count: 1 }, { _id: 'hidden', count: 1 }]
    : [{ average: 4.25 }]);
  let stored = { _id: ID, status: 'pending' };
  t.mock.method(Review, 'findByIdAndUpdate', async (id, update) => (id === ID ? (stored = { ...stored, ...update.$set }) : null));
  const request = await startServer(t);
  assert.equal((await request('/admin/reviews', 'GET', undefined, false)).status, 401);
  const list = await (await request('/admin/reviews?status=pending')).json();
  assert.deepEqual(list.counts, { all: 7, approved: 4, pending: 2, hidden: 1 });
  assert.equal(list.status, 'pending');
  assert.equal(list.average, 4.3);
  assert.equal((await request(`/admin/reviews/${ID}/status`, 'PATCH', { status: 'approved' }, false)).status, 401);
  assert.equal((await request(`/admin/reviews/${ID}/status`, 'PATCH', { status: 'deleted' })).status, 400);
  assert.equal((await request('/admin/reviews/not-an-id/status', 'PATCH', { status: 'approved' })).status, 404);
  assert.equal((await request(`/admin/reviews/${OTHER}/status`, 'PATCH', { status: 'approved' })).status, 404);
  assert.equal((await request(`/admin/reviews/${ID}/status`, 'PATCH', { status: 'approved' })).status, 200);
  assert.equal(stored.status, 'approved');
});

test('settings: public view hides moderation, admin can update either field independently', async t => {
  let stored = { heroImageUrl: 'https://example.com/hero.jpg', reviewModeration: false };
  t.mock.method(SiteSettings, 'findById', async () => stored);
  t.mock.method(SiteSettings, 'findByIdAndUpdate', async (id, update) => (stored = { ...stored, ...update.$set }));
  const request = await startServer(t);
  assert.deepEqual((await (await request('/settings', 'GET', undefined, false)).json()).settings, { heroImageUrl: 'https://example.com/hero.jpg' });
  assert.equal((await request('/admin/settings', 'PUT', { reviewModeration: true }, false)).status, 401);
  assert.equal((await request('/admin/settings', 'PUT', { reviewModeration: 'yes' })).status, 400);
  assert.equal((await request('/admin/settings', 'PUT', {})).status, 400);
  const updated = await (await request('/admin/settings', 'PUT', { reviewModeration: true })).json();
  assert.deepEqual(updated.settings, { heroImageUrl: 'https://example.com/hero.jpg', reviewModeration: true });
  assert.deepEqual((await (await request('/admin/settings')).json()).settings, updated.settings);
});

test('renaming a category moves its products and rejects duplicates', async t => {
  let saved = false;
  const category = { _id: ID, name: 'Earbuds', slug: 'earbuds', async save() { saved = true; return this; } };
  t.mock.method(Category, 'findById', async id => (id === ID ? category : null));
  let duplicate = null;
  t.mock.method(Category, 'findOne', async query => { assert.deepEqual(query._id, { $ne: ID }); return duplicate; });
  const moves = [];
  t.mock.method(Product, 'updateMany', async (filter, update) => { moves.push([filter, update]); return { modifiedCount: 4 }; });
  const request = await startServer(t);
  assert.equal((await request(`/admin/categories/${ID}`, 'PUT', { name: 'Audio' }, false)).status, 401);
  assert.equal((await request(`/admin/categories/${ID}`, 'PUT', { name: '  ' })).status, 400);
  assert.equal((await request(`/admin/categories/${ID}`, 'PUT', { name: 'x'.repeat(51) })).status, 400);
  assert.equal((await request(`/admin/categories/${OTHER}`, 'PUT', { name: 'Audio' })).status, 404);
  duplicate = { _id: OTHER };
  assert.equal((await request(`/admin/categories/${ID}`, 'PUT', { name: 'Audio' })).status, 409);
  assert.equal(saved, false);
  duplicate = null;
  const renamed = await (await request(`/admin/categories/${ID}`, 'PUT', { name: ' Wireless Audio ' })).json();
  assert.equal(renamed.productsUpdated, 4);
  assert.equal(category.name, 'Wireless Audio');
  assert.equal(category.slug, 'wireless-audio');
  assert.deepEqual(moves, [[{ category: 'Earbuds' }, { $set: { category: 'Wireless Audio' } }]]);
});

test('bulk product actions validate input and apply one update to every selected product', async t => {
  const calls = [];
  t.mock.method(Product, 'updateMany', async (filter, update) => { calls.push(['update', filter, update]); return { modifiedCount: filter._id.$in.length }; });
  t.mock.method(Product, 'deleteMany', async filter => { calls.push(['delete', filter]); return { deletedCount: filter._id.$in.length }; });
  const request = await startServer(t);
  assert.equal((await request('/admin/products/bulk', 'POST', { ids: [ID], action: 'hide' }, false)).status, 401);
  for (const body of [{ ids: [], action: 'hide' }, { ids: ['bad'], action: 'hide' }, { ids: [ID], action: 'explode' }, { ids: [ID], action: 'availability', availability: 'soon' }, { ids: 'x', action: 'hide' }]) {
    assert.equal((await request('/admin/products/bulk', 'POST', body)).status, 400, JSON.stringify(body));
  }
  assert.equal(calls.length, 0);
  assert.equal((await (await request('/admin/products/bulk', 'POST', { ids: [ID, OTHER, ID], action: 'hide' })).json()).count, 2);
  await request('/admin/products/bulk', 'POST', { ids: [ID], action: 'show' });
  await request('/admin/products/bulk', 'POST', { ids: [ID], action: 'availability', availability: 'out_of_stock' });
  assert.equal((await (await request('/admin/products/bulk', 'POST', { ids: [ID], action: 'delete' })).json()).count, 1);
  assert.deepEqual(calls.map(c => c[2]?.$set ?? c[0]), [{ isActive: false }, { isActive: true }, { availability: 'out_of_stock' }, 'delete']);
  assert.deepEqual(calls[0][1], { _id: { $in: [ID, OTHER] } });
});
