import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkScreen, parseScreen } from '../lib/check.ts';
import { app } from './app.ts';

const post = (name: string, body?: object) =>
  app.request(`/actions/${name}`, { method: 'POST', body: JSON.stringify(body ?? {}) });

test('every screen is valid', async () => {
  for (const path of ['home', 'offers', 'offers/coffee', 'offers/gym', 'profile']) {
    const response = await app.request(`/screens/${path}`);
    assert.equal(response.status, 200, path);
    assert.deepEqual(checkScreen(await response.json()), [], path);
  }
  assert.equal((await app.request('/screens/offers/none')).status, 404);
});

test('actions answer with a valid new screen', async () => {
  const replies = [
    await post('offers.more'),
    await post('offer.activate', { offerId: 'coffee' }),
    await post('profile.save', { name: ' Ravi ' }),
  ];
  for (const reply of replies) assert.deepEqual(checkScreen((await reply.json()).screen), []);
  assert.match(await (await app.request('/screens/home')).text(), /Welcome back, Ravi/);
});

test('bad input is refused', async () => {
  assert.equal((await post('profile.save', { name: ' ' })).status, 400);
  assert.equal((await post('offer.activate', { offerId: 'none' })).status, 404);
});

test('the check finds mistakes', () => {
  const problems = (elements: object) => checkScreen({ root: 'a', elements }).join('\n');
  assert.match(problems({ a: { type: 'Carousel', props: {} } }), /no component "Carousel"/);
  assert.match(problems({ a: { type: 'Hero', props: { titel: 'x' } } }), /title/);
  assert.match(problems({ a: { type: 'Grid', props: {}, children: ['a'] } }), /used twice/);
  assert.match(problems({ a: { type: 'Grid', props: {}, children: ['b'] } }), /not in "elements"/);
  const press = { action: 'navigate', params: { to: '//evil.test' } };
  assert.match(problems({ a: { type: 'Button', props: { label: 'x' }, on: { press } } }), /Start with one/);
  assert.match(parseScreen('{').problems[0], /not valid JSON/);
});
