import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadImage, signParams, MAX_IMAGE_BYTES, UPLOAD_FOLDER } from '../src/controllers/uploadController.js';
import app from '../src/app.js';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
const response = () => ({ code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });
const call = async body => { const res = response(); await uploadImage({ body }, res, error => { throw error; }); return res; };
const KEYS = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];

function useConfig(t, values = { CLOUDINARY_CLOUD_NAME: 'demo-cloud', CLOUDINARY_API_KEY: '1234', CLOUDINARY_API_SECRET: 'secret-value' }) {
  const saved = Object.fromEntries(KEYS.map(key => [key, process.env[key]]));
  for (const key of KEYS) { if (values[key] === undefined) delete process.env[key]; else process.env[key] = values[key]; }
  t.after(() => { for (const key of KEYS) { if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key]; } });
}

test('signatures match the worked example in the Cloudinary documentation', () => {
  assert.equal(
    signParams({ timestamp: 1315060510, public_id: 'sample_image', eager: 'w_400,h_300,c_pad|w_260,h_200,c_crop' }, 'abcd'),
    'bfd09f95f331f558cbd1320e67aa8d488770583e',
  );
});

test('image upload is signed on the server and returns the hosted HTTPS URL', async t => {
  useConfig(t);
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url, form: options.body };
    return { ok: true, status: 200, json: async () => ({ secure_url: 'https://res.cloudinary.com/demo-cloud/image/upload/v1/ravixmobile/a.png', public_id: 'ravixmobile/a' }) };
  });
  const res = await call({ image: PNG });
  assert.equal(res.code, 201);
  assert.equal(res.body.url, 'https://res.cloudinary.com/demo-cloud/image/upload/v1/ravixmobile/a.png');
  assert.equal(sent.url, 'https://api.cloudinary.com/v1_1/demo-cloud/image/upload');
  assert.equal(sent.form.get('file'), PNG);
  assert.equal(sent.form.get('api_key'), '1234');
  assert.equal(sent.form.get('folder'), UPLOAD_FOLDER);
  const timestamp = Number(sent.form.get('timestamp'));
  assert.ok(Math.abs(timestamp - Date.now() / 1000) < 5);
  assert.equal(sent.form.get('signature'), signParams({ folder: UPLOAD_FOLDER, timestamp }, 'secret-value'));
  assert.equal(sent.form.get('api_secret'), null);
  assert.equal(JSON.stringify(res.body).includes('secret-value'), false);
});

test('image upload rejects bad input before contacting Cloudinary and reports host errors', async t => {
  useConfig(t);
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'Invalid Signature' } }) }));
  assert.equal((await call({ image: 'https://example.com/a.png' })).code, 400);
  assert.equal((await call({ image: 'data:text/html;base64,PGI+' })).code, 400);
  assert.equal((await call({ image: 'data:image/png;base64,***' })).code, 400);
  assert.equal((await call({ image: `data:image/png;base64,${'A'.repeat(Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 4)}` })).code, 413);
  assert.equal(fetchMock.mock.callCount(), 0);
  const rejected = await call({ image: PNG });
  assert.equal(rejected.code, 502);
  assert.match(rejected.body.message, /Invalid Signature/);
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('network down'); });
  assert.equal((await call({ image: PNG })).code, 502);
});

test('image upload reports missing configuration', async t => {
  useConfig(t, {});
  assert.equal((await call({ image: PNG })).code, 503);
});

test('image upload route requires an admin session', async t => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/admin/uploads`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: PNG }) });
  assert.equal(res.status, 401);
});
