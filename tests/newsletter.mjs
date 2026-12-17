import assert from 'node:assert/strict';
import test from 'node:test';
import { handleNewsletter } from '../functions/_newsletter.mjs';

const origin = 'https://cafecomletras.com.br';
const email = 'leitor@example.test';
const form = { email, consent: true };
const submit = (data, { key = 'fixture', from = origin, method = 'POST' } = {}) =>
  handleNewsletter(new Request(origin + '/api/newsletter', {
    method,
    headers: { Origin: from, 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(data) : undefined,
  }), key);

test('newsletter validates origin, consent, email and size and ignores the honeypot', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response());
  assert.equal((await submit(form, { method: 'GET' })).status, 405);
  assert.equal((await submit(form, { from: 'https://example.test' })).status, 403);
  assert.equal((await submit({ ...form, consent: 'true' })).status, 400);
  assert.equal((await submit({ ...form, email: 'invalid' })).status, 400);
  const bot = await submit({ ...form, website: 'bot' });
  assert.equal(bot.status, 200);
  assert.equal((await bot.json()).created, undefined);
  assert.equal((await submit({ ...form, website: 'x'.repeat(2048) })).status, 413);
  assert.equal((await submit(form, { key: '' })).status, 503);
  assert.equal(fetch.mock.callCount(), 0);
});

test('newsletter creates contacts exclusively in the Café com Letras list', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.egoiapp.com/lists/1/contacts');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers.Apikey, 'fixture');
    assert.equal(options.redirect, 'manual');
    assert.deepEqual(JSON.parse(options.body).base, { email });
    return new Response(null, { status: 201 });
  });
  const response = await submit(form);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).created, true);
  assert.equal(fetch.mock.callCount(), 1);
});

test('newsletter handles active duplicates without modifying contacts', async t => {
  let contact = { email, status: 'active', email_status: 'active' };
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.redirect, 'manual');
    if (options.method === 'POST') return new Response(null, { status: 409 });
    assert.equal(new URL(url).searchParams.get('email'), email);
    assert.equal(options.method, undefined);
    return Response.json({ items: [{ base: contact }] });
  });
  const duplicate = await submit(form);
  assert.equal(duplicate.status, 200);
  assert.equal((await duplicate.json()).created, undefined);
  contact = { ...contact, status: 'removed', email_status: 'inactive' };
  assert.equal((await submit(form)).status, 409);
  assert.equal(fetch.mock.callCount(), 4);
});

test('newsletter never follows vendor redirects or exposes vendor response bodies', async t => {
  t.mock.method(console, 'error', () => {});
  const fetch = t.mock.method(globalThis, 'fetch', async (_, options) => {
    assert.equal(options.redirect, 'manual');
    return new Response('private upstream details', { status: 302, headers: { Location: 'https://example.test' } });
  });
  const response = await submit(form);
  assert.equal(response.status, 502);
  assert.doesNotMatch(await response.text(), /private upstream/);
  assert.equal(fetch.mock.callCount(), 1);
});
