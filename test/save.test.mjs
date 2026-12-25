// Run: node --test test/*.test.mjs
// The account's saved game must survive opening the app and leaving without opening the game.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const from = app.indexOf('async function cloudSave('), to = app.indexOf('async function cloudScore(');
const src = app.slice(from, to);

// Runs cloudSave with a given state and says what reached the account.
async function run(G, pick) {
  const calls = [];
  const sb = { from: () => ({
    upsert: async row => { calls.push(['save', row.game]); return {}; },
    delete: () => ({ eq: async () => { calls.push(['delete']); return {}; } }),
  }) };
  await new Function('user', 'sb', 'G', 'pick', 'setCloud', 'cloudT', src + '; return cloudSave(pick);')(
    { id: 'u1' }, sb, G, pick, () => {}, null);
  return calls;
}
const game = { diff: 'easy' };

test('no game open: the account is left alone', async () => {
  assert.deepEqual(await run(null), []);
});
test('a game being played is saved', async () => {
  assert.deepEqual(await run(game), [['save', game]]);
});
test('a finished game is removed from the account', async () => {
  assert.deepEqual(await run({ done: true }), [['delete']]);
});
test('a guest game brought along at sign-in is saved, though no game is open', async () => {
  assert.deepEqual(await run(null, game), [['save', game]]);
});
