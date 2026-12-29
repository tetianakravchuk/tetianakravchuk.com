import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { onRequest, SECURITY_HEADERS } from '../functions/_middleware.js';

const original = readFileSync('_headers','utf8');
const policy = SECURITY_HEADERS['Content-Security-Policy'];
const html = '<!doctype html><script>window.untrusted = true</script>';
async function run(path = '/', { method = 'GET', response = null } = {}) {
  let forwarded;
  const result = await onRequest({
    request: new Request('https://tetianakravchuk.com'+path, {method, headers: {'If-None-Match':'"old"', 'If-Modified-Since':'Tue, 01 Dec 2026 00:00:00 GMT'}}),
    next: async request => {
      forwarded = request;
      return response || new Response(method === 'HEAD' ? null : html, {
        headers: {'Content-Type':'text/html; charset=UTF-8', 'ETag':'"old"', 'Last-Modified':'Tue, 01 Dec 2026 00:00:00 GMT'}
      });
    }
  });
  return {result, forwarded};
}
test('CSP preserves every original security header and adds only a fresh script nonce', async () => {
  for (const [name,value] of Object.entries(SECURITY_HEADERS)) assert.ok(original.includes(name+': '+value));
  const {result,forwarded} = await run();
  const actual = result.headers.get('Content-Security-Policy');
  const nonce = actual.match(/'nonce-([A-Za-z0-9+/]{32})'/)?.[1];
  assert.ok(nonce);
  assert.equal(actual.replace(" 'nonce-"+nonce+"'",""),policy);
  assert.doesNotMatch(actual.match(/script-src [^;]+/)[0],/unsafe-inline|unsafe-eval|\*/);
  for (const [name,value] of Object.entries(SECURITY_HEADERS)) if (name!=='Content-Security-Policy') assert.equal(result.headers.get(name),value);
  assert.match(result.headers.get('Cache-Control'),/no-store/);
  assert.equal(result.headers.get('ETag'),null);
  assert.equal(result.headers.get('Last-Modified'),null);
  assert.equal(forwarded.headers.get('If-None-Match'),null);
  assert.equal(forwarded.headers.get('If-Modified-Since'),null);
  assert.equal(await result.text(),html); // Never bless arbitrary inline scripts.
  const second = (await run()).result.headers.get('Content-Security-Policy');
  assert.notEqual(second,actual);
  const head = (await run('/',{method:'HEAD'})).result;
  assert.match(head.headers.get('Content-Security-Policy'),/'nonce-/);
  assert.equal(await head.text(),'');
});
test('private academy, static downloads, non-HTML and redirects bypass nonce changes', async () => {
  for (const path of ['/academy','/academy/','/academy/index.html','/assets/resume/Tetiana_Kravchuk_Resume.pdf','/cdn-cgi/challenge-platform/test']) {
    const response = new Response('unchanged',{headers:{'Cache-Control':'private, no-store'}});
    assert.equal((await run(path,{response})).result,response);
  }
  for (const response of [new Response('x',{headers:{'Content-Type':'application/javascript'}}), Response.redirect('https://tetianakravchuk.com/pages/resume',301)]) {
    assert.equal((await run('/pages/resume.html',{response})).result,response);
  }
  const routes = JSON.parse(readFileSync('_routes.json','utf8'));
  assert.ok(routes.include.length + routes.exclude.length <= 100);
  assert.ok(routes.include.includes('/'));
  assert.ok(routes.include.includes('/pages/resume'));
  assert.ok(routes.include.includes('/projects/wph-ai-platform/'));
  assert.ok(routes.exclude.includes('/academy/*'));
  assert.ok(routes.exclude.includes('/assets/*'));
  assert.ok(routes.include.every(x=>!x.includes('*')&&!x.startsWith('/academy')&&!x.startsWith('/assets')));
});
test('homepage serves compact media and licensed local fonts without blocking remote font CSS', () => {
  const home=readFileSync('index.html','utf8');
  assert.doesNotMatch(home,/fonts\.googleapis\.com/);
  for (const name of ['instrument-sans','space-grotesk','jetbrains-mono']) assert.equal(readFileSync('assets/fonts/'+name+'.woff2').subarray(0,4).toString(),'wOF2');
  for (const name of ['instrumentsans','spacegrotesk','jetbrainsmono']) assert.match(readFileSync('assets/fonts/'+name+'-OFL.txt','utf8'),/SIL OPEN FONT LICENSE/i);
  for (const name of ['wph-cinematic-poster','rag-explorer-poster','agent-eval-poster']) {
    assert.ok(home.includes(name+'-optimized.webp'));
    assert.ok(readFileSync('assets/images/'+name+'-optimized.webp').length < readFileSync('assets/images/'+name+'.jpg').length);
  }
  assert.match(readFileSync('assets/portfolio-premium.css','utf8'),/\.premium-hero-grid \{[^}]*align-items: start/);
});

test('homepage defers only ordinary below-fold content and preserves explicit media geometry', () => {
  const home=readFileSync('index.html','utf8');
  const gallery=home.match(/<section[^>]*id="wph-videos"[\s\S]+?<\/section>/)[0];
  const videos=[...gallery.matchAll(/<video[^>]+>/g)].map(x=>x[0]);
  assert.equal(videos.length,4);
  const primary=videos.find(video=>video.includes('aria-label="WPH Source Recovery walkthrough"'));
  assert.ok(primary);
  assert.doesNotMatch(primary,/loading="lazy"/);
  assert.equal(videos.filter(video=>video.includes('loading="lazy"')).length,3);
  for(const video of videos) {
    assert.match(video,/width="1280" height="720"/);
    assert.match(video,/preload="none"/);
  }
  const css=readFileSync('assets/portfolio-premium.css','utf8');
  assert.match(css,/\.premium-home main > \.container > \.premium-section \{\s*content-visibility: auto/);
  assert.match(css,/contain-intrinsic-block-size: auto var\(--section-reserve/);
  assert.match(css,/:is\(:target, :focus-within, :has\(:target\)\) \{\s*content-visibility: visible/);
});

test('homepage critical font declarations match the licensed source and hero image loading is responsive', () => {
  const home=readFileSync('index.html','utf8');
  const fontRules=readFileSync('assets/fonts/home-fonts.css','utf8').trim();
  assert.ok(home.includes('<style>\n'+fontRules+'\n  </style>'));
  assert.doesNotMatch(home,/rel="stylesheet" href="\/assets\/fonts\/home-fonts\.css/);
  const preload=home.match(/<link rel="preload" as="image"[^>]+>/)[0];
  const image=home.match(/<img src="\/assets\/images\/wph-cinematic-poster-optimized\.webp"[^>]+>/)[0];
  assert.match(preload,/media="\(min-width: 761px\)"/);
  assert.match(image,/loading="lazy" decoding="async"/);
  assert.equal(preload.match(/imagesrcset="([^"]+)"/)[1],image.match(/srcset="([^"]+)"/)[1]);
  assert.equal(preload.match(/imagesizes="([^"]+)"/)[1],image.match(/sizes="([^"]+)"/)[1]);
  assert.ok(readFileSync('assets/images/wph-cinematic-poster-mobile.webp').length <
            readFileSync('assets/images/wph-cinematic-poster-optimized.webp').length);
});
