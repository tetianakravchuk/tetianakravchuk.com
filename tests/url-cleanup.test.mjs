import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';

const script = fs.readFileSync(new URL('../assets/url-cleanup.js', import.meta.url), 'utf8');
function clean(input) {
  const location = new URL(input, 'https://tetianakravchuk.com');
  const state = { preserved: true };
  const calls = [];
  const history = { state, replaceState(value, title, path) { calls.push({ value, title, path }); } };
  vm.runInNewContext(script, { window: { location, history }, URLSearchParams });
  if (calls.length) {
    assert.equal(calls.length, 1);
    assert.equal(calls[0].value, state);
    assert.equal(calls[0].title, '');
  }
  return calls[0]?.path ?? null;
}
test('removes the sole ChatGPT source tag without reloading or losing the fragment', () => {
  assert.equal(clean('/?utm_source=chatgpt.com'), '/');
  assert.equal(clean('/pages/resume?utm_source=chatgpt.com#experience'), '/pages/resume#experience');
});
test('preserves all other parameters, original encoding, ordering and anchors', () => {
  assert.equal(clean('/projects/wph-ai-platform/?q=a%20b&utm_source=chatgpt.com&utm_source=linkedin&flag&other=%2B#details'),
    '/projects/wph-ai-platform/?q=a%20b&utm_source=linkedin&flag&other=%2B#details');
});
test('removes duplicate and percent-encoded matching tags only', () => {
  assert.equal(clean('/?utm_source=chatgpt.com&utm%5Fsource=chatgpt%2Ecom&utm_source=partner&a=1&utm_source=chatgpt.com'), '/?utm_source=partner&a=1');
});
test('does not modify clean URLs or different sources', () => {
  assert.equal(clean('/pages/projects#main'), null);
  assert.equal(clean('/?utm_source=linkedin&next=chatgpt.com'), null);
  assert.equal(clean('/?utm_source=notchatgpt.com&other=utm_source%3Dchatgpt.com'), null);
});
