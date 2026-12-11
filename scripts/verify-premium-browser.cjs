const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.argv[2] || 'http://127.0.0.1:8168';
const timeout = 10_000;
async function run() {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    for (const width of [360,390,768,1440]) {
      const page = await browser.newPage({ viewport: { width,height:width===390 ? 844 : 900 }, reducedMotion:'reduce' });
      page.setDefaultTimeout(timeout);
      const errors = [], mediaRequests = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => { if (request.resourceType() === 'media') mediaRequests.push(request.url()); });
      async function open(relative) {
        const response=await page.goto(new URL(relative,base).href,{waitUntil:'domcontentloaded',timeout:25_000});
        assert.ok(response?.ok(), relative);
        assert.equal(await page.locator('main h1').count(),1,relative);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true,`Layout at ${width}: ${relative}`);
      }
      await open('/');
      await page.keyboard.press('Tab');
      assert.equal(await page.locator('.skip-link').evaluate(el => el===document.activeElement),true);
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('main').evaluate(el => el===document.activeElement),true);
      if (width < 850) {
        const menu=page.getByRole('button',{name:'Menu',exact:true});
        await menu.focus();
        await page.keyboard.press('Enter');
        assert.equal(await menu.getAttribute('aria-expanded'),'true');
        await page.getByRole('link',{name:'WPH',exact:true}).focus();
        await page.keyboard.press('Escape');
        assert.equal(await menu.getAttribute('aria-expanded'),'false');
        assert.equal(await menu.evaluate(el => el===document.activeElement),true);
      }
      assert.deepEqual(mediaRequests,[],'Homepage does not request MP4s before use');
      const recovery = page.getByLabel('WPH Source Recovery walkthrough',{exact:true});
      await recovery.scrollIntoViewIfNeeded();
      await recovery.evaluate(async el => {
        el.muted = true;
        el.textTracks[0].mode = 'hidden';
        await el.play();
      },undefined,{timeout});
      await page.waitForFunction(() => {
        const video = document.querySelector('video[aria-label="WPH Source Recovery walkthrough"]');
        return video.currentTime > 0 && video.textTracks[0].cues?.length > 0;
      });
      assert.equal(await recovery.evaluate(el => Math.round(el.duration)),66);
      await recovery.evaluate(el => el.pause());
      if (width===390) {
        const verifyWalkthrough = async () => {
          const advanced = await recovery.evaluate(async video => {
            video.muted = true;
            const track = video.textTracks[0];
            track.mode = 'showing';
            await video.play();
            video.currentTime = 35;
            return track.label;
          });
          assert.equal(advanced,'English');
          await page.waitForFunction(() => {
            const video = document.querySelector('video[aria-label="WPH Source Recovery walkthrough"]');
            return !video.paused && !video.seeking && video.currentTime > 35.5 &&
              [...(video.textTracks[0].activeCues || [])].some(cue => /reached human review/.test(cue.text));
          });
          assert.equal(await recovery.evaluate(video => {
            const { left, right } = video.getBoundingClientRect();
            return left >= 0 && right <= innerWidth && document.documentElement.scrollWidth <= innerWidth;
          }),true,'Player fits the mobile width without page overflow');
          await recovery.evaluate(video => video.pause());
        };
        await verifyWalkthrough();
        await page.getByRole('link',{ name:/See the engineering decisions/ }).click();
        await page.waitForURL('**/projects/wph-ai-platform/#source-recovery',{ waitUntil:'load' });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        assert.equal(await recovery.evaluate(video => {
          const { top, bottom } = video.getBoundingClientRect();
          const navBottom = document.querySelector('.premium-nav').getBoundingClientRect().bottom;
          return top >= Math.max(0,navBottom) && bottom <= innerHeight;
        }),true,'Engineering link lands with the complete player visible before scrolling');
        await verifyWalkthrough();
        console.log('390px homepage and case-study walkthrough play, seek, and show English cues.');
        await open('/');
      }
      mediaRequests.length = 0;
      await page.getByRole('link',{name:'Read the case study'}).click();
      await page.waitForURL('**/projects/wph-ai-platform/');
      const stages=page.locator('.premium-pipeline details');
      assert.equal(await stages.count(),4);
      await stages.nth(1).locator('summary').focus();
      await page.keyboard.press('Enter');
      assert.equal(await stages.nth(1).getAttribute('open'),'');
      assert.equal(await stages.nth(0).getAttribute('open'),null);
      assert.equal(await page.getByRole('link',{name:'Run the PostgreSQL simulation'}).isVisible(),true);
      assert.deepEqual(mediaRequests,[],'WPH videos do not preload');
      assert.equal(await page.locator('#source-recovery').getByLabel('WPH Source Recovery walkthrough').count(),1);
      if (width===1440) {
        const clip=page.getByLabel('Sunes jul',{exact:true});
        await clip.scrollIntoViewIfNeeded();
        await clip.evaluate(el => { el.muted=true; return el.play(); },undefined,{timeout});
        assert.equal(await clip.evaluate(el => el.paused),false,'Nordic narration clip starts');
        const track=await clip.evaluate(el => { const track=el.textTracks[0]; track.mode='hidden'; return track.label; });
        assert.equal(track,'English');
        await page.waitForFunction(() => document.querySelector('video[aria-label="Sunes jul"]').textTracks[0].cues?.length > 0);
        await clip.evaluate(el => { el.currentTime=8; });
        await page.waitForFunction(() => {
          const clip=document.querySelector('video[aria-label="Sunes jul"]');
          return !clip.seeking && clip.currentTime >= 8;
        });
        const next=page.getByLabel('RAG Explorer',{exact:true});
        await next.evaluate(el => { el.muted=true; return el.play(); },undefined,{timeout});
        assert.equal(await clip.evaluate(el => el.paused),true,'Playing another clip pauses the first');
      }
      await open('/projects/wph-architecture/');
      await page.getByRole('button',{name:'Next step'}).click();
      assert.match(await page.locator('#arch-version').innerText(),/v1/);
      await page.getByRole('button',{name:'Reset'}).click();
      assert.match(await page.locator('#arch-version').innerText(),/v0/);
      await open('/projects/ai-agent-evaluation/');
      await page.locator('#scenario').selectOption('malformed');
      await page.waitForFunction(() => /malformed|invalid/i.test(document.querySelector('#schema').textContent));
      assert.deepEqual(errors,[],'No uncaught JavaScript errors');
      await page.close();
      console.log(`Browser flow passed at ${width}px.`);
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode=1; });
