import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const home = 'index.html';
const project = 'projects/wph-ai-platform/index.html';
const read = path => readFileSync(path, 'utf8');

test('the original concept film remains playable on both pages with no eager media fetch', () => {
  const media = 'assets/video/wph-cinematic-promo..mp4';
  assert.ok(statSync(media).size > 0);
  for (const page of [home, project]) {
    const s = read(page);
    assert.match(s, /<video\b[^>]*controls[^>]*playsinline[^>]*preload="none"[^>]*>\s*<source src="\/assets\/video\/wph-cinematic-promo\.\.mp4"/);
    assert.match(s, /\/assets\/video\/captions\/wph-concept-film\.vtt/);
  }
});

test('technical walkthroughs and full product overview remain discoverable', () => {
  for (const page of [home, project]) {
    const s = read(page);
    assert.match(s, /https:\/\/youtu\.be\/XlATAL1rO5w/);
    for (const clip of ['wph-rag-explorer','wph-agent-evaluation']) {
      assert.ok(s.includes(clip + '.mp4'));
      assert.ok(s.includes(clip + '.vtt'));
      assert.ok(existsSync('assets/video/' + clip + '.mp4'));
    }
  }
  assert.match(read(project), /id="technical-deep-dives"/);
});
