const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const origin = process.argv[2] || 'http://127.0.0.1:8168';

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
    proxy: process.env.PLAYWRIGHT_PROXY ? {server: process.env.PLAYWRIGHT_PROXY} : undefined,
  });
  try {
    for (const isMobile of [false, true]) {
      const width = isMobile ? 390 : 1440;
      const page = await browser.newPage({
        viewport: {width, height: 900}, isMobile, hasTouch: isMobile,
      });
      page.setDefaultTimeout(15_000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const mediaRequests = [];
      page.on('request', request => {
        if (request.url().endsWith('/wph-source-recovery.mp4')) mediaRequests.push(request.url());
      });
      const home = await page.goto(origin, {waitUntil: 'domcontentloaded'});
      assert.ok(home?.ok());
      await page.getByRole('link', {name: /watch source recovery/i}).click();
      await page.waitForURL('**/projects/wph-ai-platform/#source-recovery-walkthrough');
      const feature = page.locator('#source-recovery-walkthrough');
      const player = feature.getByLabel('WPH source recovery walkthrough');
      await player.scrollIntoViewIfNeeded();
      await player.waitFor({state: 'visible'});
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.match(await feature.innerText(), /22 verified sources and 3 still pending/);
      assert.deepEqual(mediaRequests, [], 'MP4 is load-on-play');
      await player.evaluate(video => video.play());
      await page.waitForFunction(() => {
        const video = document.querySelector('#source-recovery-walkthrough video');
        return video.currentTime > 0.5 && !video.paused && video.webkitAudioDecodedByteCount > 0;
      });
      assert.equal(await player.evaluate(video => video.muted), false);
      assert.equal(await player.evaluate(video => Math.round(video.duration)), 66);
      await player.evaluate(video => {
        video.pause();
        video.textTracks[0].mode = 'showing';
        video.currentTime = 36;
      });
      await page.waitForFunction(() => {
        const video = document.querySelector('#source-recovery-walkthrough video');
        return !video.seeking && video.currentTime === 36 &&
          Array.from(video.textTracks[0].activeCues || []).some(cue => cue.text.includes('five consecutive'));
      });
      await player.evaluate(video => video.play());
      await page.waitForFunction(() => document.querySelector('#source-recovery-walkthrough video').currentTime > 36.2);
      assert.deepEqual(errors, []);
      console.log(`${isMobile ? 'Mobile' : 'Desktop'} Chromium (${width}px): link, video, audio, seek, captions and resume passed.`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
