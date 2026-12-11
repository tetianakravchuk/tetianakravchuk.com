import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const read = path => readFileSync(path,'utf8');
const home = read('index.html'), wph = read('projects/wph-ai-platform/index.html');

test('homepage leads with applied AI and preserves recruiting and project routes', () => {
  assert.match(home, /<title>[^<]*Applied AI Engineer/);
  for (const path of ['/projects/wph-ai-platform/','/pages/resume.html','/pages/projects.html','/pages/contact.html','/assets/resume/Tetiana_Kravchuk_Resume.pdf']) {
    assert.ok(home.includes(`href="${path}`) || home.includes(`href="${path.slice(1)}`), path);
    assert.ok(existsSync(path.endsWith('/') ? path.slice(1)+'index.html' : path.slice(1)), path);
  }
  assert.match(home, /Advisor360°/);
  assert.doesNotMatch(home, /<iframe|<video\b[^>]*autoplay/);
});

test('WPH gallery links to real files and each video stays load-on-play', () => {
  assert.match(wph, /id="nordic-videos"/);
  for (const s of [home,wph]) {
    for (const [,attrs,body] of s.matchAll(/<video\b([^>]*)>([\s\S]*?)<\/video>/g)) {
      assert.match(attrs, /preload="none"/);
      assert.doesNotMatch(attrs, /autoplay/);
      for (const [,path] of (attrs+body).matchAll(/(?:src|poster)="\/(assets\/[^"]+)"/g)) assert.ok(existsSync(path.split(/[?#]/, 1)[0]), path);
    }
  }
  for (const name of ['denmark','norway','sweden-sunes-jul','nordic-noir-translations']) {
    assert.ok(wph.includes(`/assets/video/nordic/${name}.mp4`));
    assert.ok(statSync(`assets/video/nordic/${name}.mp4`).size < 3_000_000);
    if (name !== 'nordic-noir-translations') assert.match(read(`assets/video/captions/${name}.vtt`), /^WEBVTT\n\n\d/);
  }
  assert.match(wph, /nordic-noir-english-bylines\.csv/);
});

test('case study has native interactive stages and clearly separates production from demos', () => {
  assert.equal((wph.match(/<details name="wph-pipeline"/g)||[]).length,4);
  assert.match(wph, /Stay pending · no promotion/);
  assert.match(wph, /public simulations do not connect to production/);
  assert.match(wph, /id="data-engineering"/);
  assert.match(wph, /id="live-vs-demo"/);
});

test('portfolio and case study each have canonical and social preview metadata', () => {
  for (const [s,url,asset] of [
    [home,'https://tetianakravchuk.com/','portfolio-premium-og.png'],
    [wph,'https://tetianakravchuk.com/projects/wph-ai-platform/','wph-premium-og.png'],
  ]) {
    assert.ok(s.includes(`rel="canonical" href="${url}"`));
    assert.ok(s.includes(asset));
    const png=readFileSync(`assets/images/${asset}`);
    assert.equal(png.readUInt32BE(16),1200);
    assert.equal(png.readUInt32BE(20),630);
  }
});
