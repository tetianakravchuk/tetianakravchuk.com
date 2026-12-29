// Run against a static server that supports byte ranges:
// node scripts/verify-wph-source-recovery.cjs http://127.0.0.1:8168
const assert = require('node:assert/strict');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium, webkit } = require('playwright');

const base = process.argv[2] || 'http://127.0.0.1:8168';
const engine = process.env.BROWSER_ENGINE || 'chromium';
const origin = new URL(base).origin;
const screenshots = process.env.CAPTION_SCREENSHOTS;
const player = '.wph-featured-video > video';
const mp4 = '/assets/video/wph-source-recovery.mp4';
const captions = '/assets/video/captions/wph-source-recovery.vtt';
const caseStudy = '/projects/wph-ai-platform/#source-recovery';
const proof = 'Five consecutive Sweden runs reached human review with 22 verified sources and 3 pending sources per run. No records were approved or published by the workflow.';

async function run() {
  const browser = await (engine === 'webkit' ? webkit : chromium).launch(
    engine === 'chromium' && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH } : {},
  );
  try {
    if (screenshots) mkdirSync(screenshots, { recursive: true });
    for (const width of [390, 768, 1280]) {
      for (const [name, route] of [['home', '/#wph-videos'], ['case-study', caseStudy]]) {
        console.log(`START ${engine} ${name} ${width}px`);
        const page = await browser.newPage({ viewport: { width, height: 844 } });
        page.setDefaultTimeout(10_000);
        await page.route('**/*', route => new URL(route.request().url()).origin === origin
          ? route.continue() : route.abort());
        const requested = [], responses = [];
        page.on('request', request => requested.push(new URL(request.url()).pathname));
        page.on('response', response => responses.push([new URL(response.url()).pathname, response.status()]));
        try {
          await page.clock.setFixedTime(new Date('2026-12-22T12:00:00Z'));
          const video = page.locator(player);
          async function verifyAnchor() {
            await page.waitForFunction(selector => {
              const element = document.querySelector(selector);
              if (!element) return false;
              const box = element.getBoundingClientRect();
              return box.top >= 0 && box.bottom <= innerHeight;
            }, player);
          }
          const response = await page.goto(new URL(route, base).href, { waitUntil: 'load' });
          assert.ok(response.ok());
          assert.deepEqual(await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth]), [width, width]);
          await verifyAnchor();
          await page.reload({ waitUntil: 'load' });
          await verifyAnchor();
          console.log(`ANCHOR ${engine} ${name} ${width}px`);
          assert.equal(await video.getAttribute('preload'), 'none');
          assert.equal(await video.getAttribute('aria-label'), 'WPH Source Recovery walkthrough');
          assert.equal(await video.locator('track[kind=captions][srclang=en][label=English]').count(), 1);
          if (engine === 'webkit' && requested.includes(mp4)) {
            // This WebKit port requests the existing source on load even with preload=none.
            console.warn(`KNOWN WebKit eager request: ${name} ${width}px`);
          } else {
            assert.ok(!requested.includes(mp4), 'No movie request before playback');
          }
          assert.ok(!requested.includes(captions), 'No caption request before selecting English');
          assert.ok((await page.locator('.wph-featured-video').innerText()).includes(proof));

          // Check focus in both engines. Chromium also supports Space on the video
          // host; exercise WebKit playback through the media API instead.
          await video.evaluate(el => { el.muted = true; });
          await page.keyboard.press('Tab');
          await video.focus();
          assert.equal(await video.evaluate(el => el.matches(':focus-visible') &&
            getComputedStyle(el).outlineWidth === '3px' && getComputedStyle(el).outlineOffset === '-4px'), true);
          // Do not return a media play() promise across the Playwright protocol.
          // A pending WebKit media promise can otherwise hang evaluation forever.
          // Record rejection explicitly and require real playback progress below.
          const togglePlayback = () => engine === 'chromium' ? page.keyboard.press('Space')
            : video.evaluate(el => {
              delete el.dataset.playbackError;
              if (!el.paused) { el.pause(); return; }
              el.play().catch(error => { el.dataset.playbackError = String(error); });
            });
          const state = expression => page.waitForFunction(expression, player);
          const waitForPlayback = async () => {
            try {
              await state(sel => {
                const el = document.querySelector(sel);
                if (el.dataset.playbackError) throw new Error(el.dataset.playbackError);
                return !el.paused && el.currentTime > 0.15;
              });
            } catch (error) {
              const detail = await video.evaluate(el => ({
                paused: el.paused, time: el.currentTime, readyState: el.readyState,
                networkState: el.networkState, currentSrc: el.currentSrc,
                mediaError: el.error?.message, playbackError: el.dataset.playbackError,
              }));
              console.error('Playback state', detail);
              throw error;
            }
          };
          if (name === 'home' && width === 768) {
            // Real user journey: watch the festive film, then start the
            // walkthrough on the same page. The foreground player must win.
            const village = page.locator('.holiday-village');
            await village.scrollIntoViewIfNeeded();
            await page.waitForFunction(() => {
              const el = document.querySelector('.holiday-village-video');
              return !el.paused && el.currentTime > .15;
            }, null, {timeout: 20_000});
            await video.scrollIntoViewIfNeeded();
            await video.focus();
          }
          console.log(`PLAY ${engine} ${name} ${width}px`);
          await togglePlayback();
          await waitForPlayback();
          await page.waitForFunction(() => {
            const el = document.querySelector('.holiday-village-video');
            return el.paused && !el.hasAttribute('src');
          });
          assert.equal(Math.round(await video.evaluate(el => el.duration)), 66);
          await togglePlayback();
          await state(sel => document.querySelector(sel).paused);
          await togglePlayback();
          await waitForPlayback();
          console.log(`CAPTIONS ${engine} ${name} ${width}px`);
          await video.evaluate(el => { el.querySelector('track').track.mode = 'showing'; el.currentTime = 35; });
          await state(sel => {
            const el = document.querySelector(sel);
            return !el.seeking && !el.paused && el.currentTime > 35.25 && el.currentTime < 38 &&
              el.querySelector('track').track.activeCues?.length > 0;
          });

          const cues = await video.evaluate(el => [...el.querySelector('track').track.cues].map(cue => ({
            start: cue.startTime, end: cue.endTime, text: cue.text, line: cue.line, snap: cue.snapToLines,
          })));
          assert.equal(cues.length, 18);
          for (const [i, cue] of cues.entries()) {
            assert.ok(cue.end > cue.start && (!i || cues[i - 1].end <= cue.start));
          }
          for (const start of ['a platform', 'a remote connection', 'while the rest']) {
            assert.ok(cues.some(cue => cue.text.startsWith(start)));
          }
          assert.ok(cues.some(cue => cue.end === 51.73 && cue.text.endsWith('still needed evidence.')));
          assert.ok(!cues.some(cue => cue.text.trim() === 'evidence.'));
          assert.deepEqual(cues.filter(cue => cue.start >= 34 && cue.end < 47.2).map(cue => [cue.line, cue.snap]), [
            [37, false], [37, false], [37, false],
          ]);
          assert.ok(responses.some(([path, status]) => path === captions && [200, 304].includes(status)));
          if (engine === 'chromium') {
            assert.ok(responses.some(([path, status]) => path === mp4 && status === 206));
          } else {
            assert.ok(responses.some(([path, status]) => path === mp4 && [200, 206].includes(status)));
          }
          const partial = await page.request.get(new URL(mp4, base).href, { headers: { Range: 'bytes=0-1023' } });
          assert.equal(partial.status(), 206);
          assert.match(partial.headers()['content-range'], /^bytes 0-1023\/\d+$/);

          if (screenshots) {
            // Capture the native caption in each audited cue. Control state is driven
            // by pointer position/playback, not by changing the controls attribute.
            for (const seconds of [35, 40, 45, 50.9]) {
              await video.evaluate((el, time) => { el.pause(); el.currentTime = time; }, seconds);
              await state(sel => {
                const el = document.querySelector(sel);
                return !el.seeking && el.querySelector('track').track.activeCues?.length > 0;
              });
              await video.hover();
              await video.screenshot({ path: join(screenshots, `${name}-${width}-${seconds}-controls.png`) });
              if (seconds === 40) {
                await page.mouse.move(1, 1);
                await video.evaluate(el => { el.blur(); return el.play(); });
                await state(sel => document.querySelector(sel).currentTime >= 42.3);
                await video.screenshot({ path: join(screenshots, `${name}-${width}-40-playing.png`) });
              }
            }
            await video.evaluate(el => el.play());
          }
          console.log(`END ${engine} ${name} ${width}px`);
          await video.evaluate(el => { el.currentTime = el.duration - 0.65; });
          await state(sel => document.querySelector(sel).ended);

          if (name === 'home') {
            await Promise.all([
              page.waitForURL(new URL(caseStudy, base).href, { waitUntil: 'load' }),
              page.getByRole('link', { name: 'See the engineering decisions' }).click(),
            ]);
            assert.equal(new URL(page.url()).hash, '#source-recovery');
            await verifyAnchor();
          }
          console.log(`PASS ${engine} ${name} ${width}px`);
        } finally {
          await page.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
