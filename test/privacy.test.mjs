// Run: node --test test/*.test.mjs
// Visit counts must not receive the sign-in keys that email links put after the # in the address.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('sign-in keys are cut from the address before a visit is counted', () => {
  const app = read('app.js');
  const from = app.indexOf('const cleanVisit'), to = app.indexOf('const SUPA_URL');
  assert.ok(from > 0 && to > from);
  const window = {};
  new Function('window', app.slice(from, to))(window);
  // The way Vercel's script picks up its queue.
  let rule = e => e;
  window.vaq.forEach(([name, fn]) => { if (name === 'beforeSend') rule = fn; });
  const out = rule({ type: 'pageview', url: 'https://example.com/?ref=x#access_token=SECRET&refresh_token=SECRET2&type=recovery' });
  assert.equal(out.url, 'https://example.com/?ref=x');
  assert.equal(out.type, 'pageview');
});

test('the counting script is deferred, so app.js sets the rule first', () => {
  const html = read('index.html');
  assert.match(html, /<script defer src="\/_vercel\/insights\/script\.js">/);
  assert.match(html, /<script src="app\.js"><\/script>/);
});

test('the privacy page is linked from the home screen and the sign-in form', () => {
  const html = read('index.html');
  const home = html.slice(html.indexOf('id="home"'), html.indexOf('id="game"'));
  const auth = html.slice(html.indexOf('id="authForm"'), html.indexOf('</form>'));
  assert.ok(home.includes('href="/privacy.html"') && auth.includes('href="/privacy.html"'));
});

test('the privacy page has a working contact address and no placeholder', () => {
  const page = read('privacy.html');
  const m = page.match(/href="mailto:([^"]+)">([^<]+)</);
  assert.ok(m && m[1] === m[2]);
  assert.doesNotMatch(page, /\[contact email\]/);
});
