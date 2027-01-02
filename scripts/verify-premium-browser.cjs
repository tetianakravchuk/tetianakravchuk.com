const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = process.argv[2] || 'http://127.0.0.1:8168';
const timeout = 10_000;
async function run() {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    for (const width of [360,390,768,1280,1440]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 900 },
        reducedMotion: 'reduce',
        storageState: { cookies: [], origins: [{
          origin: new URL(base).origin, localStorage: [{ name: 'tk-lang', value: 'sv' }],
        }] },
      });
      // Keep this local regression independent of third-party fonts and analytics.
      await page.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin
        ? route.continue() : route.abort());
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
      await page.clock.setFixedTime(new Date('2026-12-22T12:00:00Z'));
      // Test the actual analytics URL without allowing external requests in CI.
      const analyticsRequest = page.waitForRequest(request => {
        const url = new URL(request.url());
        return url.hostname === 'gc.zgo.at' && url.pathname === '/count.js';
      });
      await open('/');
      assert.equal((await analyticsRequest).url(), 'https://gc.zgo.at/count.js',
        'Analytics script must use HTTPS even on the HTTP preview');
      assert.equal(await page.locator('script[data-goatcounter]').getAttribute('data-goatcounter'),
        'https://tetianakravchuk.goatcounter.com/count', 'Existing analytics endpoint is preserved');
      const garland = page.locator('.holiday-garland');
      assert.equal(await garland.isVisible(), true, 'Christmas garland is visible in season');
      assert.equal(await garland.getAttribute('aria-hidden'), 'true');
      assert.equal(await garland.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
      assert.equal(await garland.evaluate(el => el.getBoundingClientRect().bottom <= document.querySelector('.premium-hero-copy').getBoundingClientRect().top), true, 'Garland does not cover hero text');
      const santa = page.locator('.holiday-santa');
      assert.equal(await santa.isVisible(), true, 'Santa peeks below the navigation during Christmas');
      assert.equal(await santa.getAttribute('aria-hidden'), 'true');
      assert.equal(await santa.locator('.holiday-gift').count(), 3);
      assert.equal(await santa.evaluate(el => {
        const box = el.getBoundingClientRect();
        return getComputedStyle(el).pointerEvents === 'none' && box.left >= 0 && box.right <= innerWidth &&
          box.bottom <= document.querySelector('.premium-hero-copy').getBoundingClientRect().top;
      }), true, 'Santa and gifts do not cover links or hero text');
      const tree = page.getByRole('link', { name: 'Download my résumé from the Christmas tree' });
      const treeElement = page.locator('.holiday-tree');
      assert.equal(await tree.isVisible(), true);
      assert.equal(await tree.getAttribute('href'), '/assets/resume/Tetiana_Kravchuk_Resume.pdf');
      assert.notEqual(await tree.getAttribute('download'), null);
      assert.equal(await tree.locator('.holiday-ornament').count(), 10);
      assert.equal(await tree.evaluate(el => {
        const box = el.getBoundingClientRect();
        const actions = document.querySelector('.premium-hero-copy .actions').getBoundingClientRect();
        return box.height >= 44 && box.left >= 0 && box.right <= innerWidth && box.top >= actions.bottom;
      }), true, 'Tree is a separate, mobile-friendly download target');
      assert.equal(await tree.locator('.holiday-tree-art').evaluate(el => getComputedStyle(el).animationName), 'none');
      assert.equal(await tree.locator('.holiday-ornament').first().evaluate(el => getComputedStyle(el).animationName), 'none');
      const snow = page.locator('.holiday-snowfall');
      const snowToggle = page.locator('.holiday-snow-toggle');
      assert.equal(await snow.getAttribute('aria-hidden'), 'true');
      assert.equal(await snow.locator('.holiday-flake').count(), 24);
      assert.equal(await snow.isVisible(), false, 'Snow is hidden with reduced-motion preference');
      assert.equal(await snowToggle.isVisible(), false);
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      assert.equal(await snow.isVisible(), true);
      assert.equal(await snow.locator('.holiday-flake:visible').count(), width <= 480 ? 10 : width <= 850 ? 16 : 24);
      assert.equal(await snow.evaluate(el => {
        const box = el.getBoundingClientRect();
        return getComputedStyle(el).pointerEvents === 'none' && box.left === 0 && box.right === innerWidth &&
          box.top === 0 && box.bottom === innerHeight && document.documentElement.scrollWidth <= innerWidth;
      }), true, 'Snow stays inside viewport without interfering with clicks');
      assert.equal(await snow.locator('.holiday-flake').first().evaluate(el => getComputedStyle(el).animationName), 'holiday-snow-drift');
      assert.equal(await snowToggle.evaluate(el => el.getBoundingClientRect().height >= 44), true);
      if (width === 390) {
        await snowToggle.click();
        assert.equal(await snowToggle.innerText(), 'Resume snow');
        assert.equal(await snow.locator('.holiday-flake').first().evaluate(el => getComputedStyle(el).animationPlayState), 'paused');
        await snowToggle.click();
        assert.equal(await snowToggle.innerText(), 'Pause snow');
        assert.equal(await snow.locator('.holiday-flake').first().evaluate(el => getComputedStyle(el).animationPlayState), 'running');
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      // Reload to reset focus before the existing keyboard navigation flow.
      await open('/');
      if (width === 1280) {
        await page.evaluate(() => window.scrollTo(0, document.querySelector('#featured-project').offsetTop + 200));
        await page.waitForFunction(() => document.querySelector('.holiday-tree').classList.contains('is-docked'));
        assert.equal(await tree.evaluate(el => {
          const r = el.getBoundingClientRect();
          return getComputedStyle(el).position === 'fixed' && r.width <= 180 && r.height <= 115 && r.right <= innerWidth && r.bottom <= innerHeight;
        }), true, 'Desktop floating tree stays within viewport');
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForFunction(() => !document.querySelector('.holiday-tree').classList.contains('is-docked'));
      }
      assert.equal(await page.evaluate(() => innerWidth), width);
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(await page.locator('.lang-switch').count(), 0);
      assert.equal(await page.evaluate(() => localStorage.getItem('tk-lang')), 'sv');
      assert.equal(await page.locator('nav').getByRole('link',{name:'Résumé',exact:true,includeHidden:true}).count(), 1);
      assert.equal(await page.getByRole('heading',{name:'Building and evaluating AI workflows at Advisor360°'}).count(), 1);
      assert.deepEqual(await page.getByRole('link',{name:'LinkedIn',exact:true}).evaluateAll(links =>
        links.map(a => [a.href, a.target])), Array(3).fill(['https://www.linkedin.com/in/tetianakravchuk', '']));
      const externalDemos = await page.locator('a[target="_blank"]').evaluateAll(links =>
        links.map(a => [a.hostname, a.textContent.includes('(new tab)'), a.relList.contains('noopener')]));
      assert.deepEqual(externalDemos, [['www.worldpublishinghouses.com', true, true], ['youtu.be', true, true]]);
      assert.equal(await page.locator('a').evaluateAll(links =>
        links.filter(a => a.origin === location.origin && a.textContent.includes('↗')).length), 0);
      if (width === 390) {
        const heights = await page.locator('.footer-links a, .premium-section-tail a, .wph-video-copy a')
          .evaluateAll(links => links.map(a => a.getBoundingClientRect().height));
        assert.ok(heights.length >= 10 && heights.every(height => height >= 44), JSON.stringify(heights));
        const labels = await page.locator('.eyebrow, .kicker, .premium-section-index, .premium-visual-label')
          .evaluateAll(nodes => nodes.map(node => parseFloat(getComputedStyle(node).fontSize)));
        assert.ok(labels.length && labels.every(size => size >= 12), JSON.stringify(labels));
      }
      await page.evaluate(() => localStorage.removeItem('tk-lang'));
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
      if (width === 390) {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        assert.equal(await tree.locator('.holiday-tree-art').evaluate(el => getComputedStyle(el).animationName), 'holiday-tree-sway');
        assert.equal(await tree.locator('.holiday-ornament').first().evaluate(el => getComputedStyle(el).animationName), 'holiday-ornament-sway');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const verifyDownload = async action => {
          const [download] = await Promise.all([page.waitForEvent('download'), action()]);
          assert.equal(download.suggestedFilename(), 'Tetiana_Kravchuk_Resume.pdf');
          const contents = require('node:fs').readFileSync(await download.path());
          assert.equal(contents.subarray(0, 4).toString(), '%PDF');
          assert.equal(require('node:crypto').createHash('sha256').update(contents).digest('hex'),
            require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync('assets/resume/Tetiana_Kravchuk_Resume.pdf')).digest('hex'));
        };
        await verifyDownload(() => tree.locator('.holiday-ornament').first().click());
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await verifyDownload(() => tree.locator('.holiday-tree-label').click());
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await tree.focus();
        await verifyDownload(() => page.keyboard.press('Enter'));
        const slot = page.locator('.holiday-tree-slot');
        const closer = page.getByRole('button', { name: 'Hide floating Christmas tree' });
        await page.evaluate(() => window.scrollTo(0, document.querySelector('#featured-project').offsetTop + 200));
        await page.waitForFunction(() => document.querySelector('.holiday-tree').classList.contains('is-docked'));
        assert.equal(await tree.evaluate(el => {
          const r = el.getBoundingClientRect();
          return getComputedStyle(el).position === 'fixed' && r.width <= 90 && r.height <= 115 && r.right <= innerWidth && r.bottom <= innerHeight;
        }), true, 'Mobile floating tree is small and within viewport');
        assert.equal(await closer.isVisible(), true);
        await verifyDownload(() => tree.click());
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForFunction(() => !document.querySelector('.holiday-tree').classList.contains('is-docked'));
        assert.equal(await closer.isVisible(), false);
        assert.equal(await slot.isVisible(), true);
        await page.evaluate(() => window.scrollTo(0, document.querySelector('#featured-project').offsetTop + 200));
        await page.waitForFunction(() => document.querySelector('.holiday-tree').classList.contains('is-docked'));
        await closer.click();
        assert.equal(await tree.evaluate(el => el.classList.contains('is-docked')), false);
        assert.equal(await closer.isVisible(), false);
      }
      // The seasonal village intentionally plays when visible and motion is enabled.
      // Dedicated holiday regression verifies its playback and reduced-motion behavior.
      assert.deepEqual(mediaRequests.filter(url=>new URL(url).pathname !== '/assets/holiday/christmas-village.mp4'),[],'Homepage does not request project MP4s before use');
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
      if (width === 390) {
        const verifyWalkthrough = async () => {
          const label = await recovery.evaluate(async video => {
            video.muted = true;
            const track = video.textTracks[0];
            track.mode = 'showing';
            await video.play();
            video.currentTime = 35;
            return track.label;
          });
          assert.equal(label, 'English');
          await page.waitForFunction(() => {
            const video = document.querySelector('video[aria-label="WPH Source Recovery walkthrough"]');
            return !video.paused && !video.seeking && video.currentTime > 35.5 &&
              [...(video.textTracks[0].activeCues || [])].some(cue => /reached human review/.test(cue.text));
          });
          assert.equal(await recovery.evaluate(video => {
            const { left, right } = video.getBoundingClientRect();
            return left >= 0 && right <= innerWidth && document.documentElement.scrollWidth <= innerWidth;
          }), true, 'Player fits mobile width without overflow');
          await recovery.evaluate(video => video.pause());
        };
        await verifyWalkthrough();
        await page.getByRole('link', { name:/See the engineering decisions/ }).click();
        await page.waitForURL('**/projects/wph-ai-platform/#source-recovery', { waitUntil:'load' });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        assert.equal(await recovery.evaluate(video => {
          const { top, bottom } = video.getBoundingClientRect();
          const navBottom = document.querySelector('.premium-nav').getBoundingClientRect().bottom;
          return top >= Math.max(0, navBottom) && bottom <= innerHeight;
        }), true, 'Engineering link lands with complete player visible before scrolling');
        await verifyWalkthrough();
        console.log('390px homepage and case-study walkthrough play, seek and show English cues.');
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
      assert.deepEqual(mediaRequests.filter(url=>new URL(url).pathname !== '/assets/holiday/christmas-village.mp4'),[],'WPH project videos do not preload');
      assert.equal(await page.locator('#source-recovery').getByLabel('WPH Source Recovery walkthrough').count(),1);
      if (width===1280) {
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
      await open('/pages/resume.html');
      assert.match(await page.locator('main').innerText(), /AI ENGINEER \| AGENTIC AI, LLM EVALUATION/);
      assert.match(await page.locator('main').innerText(), /Software Engineer III — AI/);
      assert.equal(await page.locator('main a[download][href="/assets/resume/Tetiana_Kravchuk_Resume.pdf"]').count(), 1);
      await open('/projects/wph-architecture/');
      await page.getByRole('button',{name:'Next step'}).click();
      assert.match(await page.locator('#arch-version').innerText(),/v1/);
      await page.getByRole('button',{name:'Reset'}).click();
      assert.match(await page.locator('#arch-version').innerText(),/v0/);
      await open('/projects/ai-agent-evaluation/');
      await page.locator('#scenario').selectOption('malformed');
      await page.waitForFunction(() => /malformed|invalid/i.test(document.querySelector('#schema').textContent));
      if (width === 390) {
        await page.clock.setFixedTime(new Date('2027-01-07T12:00:00Z'));
        await open('/');
        assert.equal(await garland.isVisible(), true, 'Holiday garland remains through January 7');
        assert.equal(await santa.isVisible(), true, 'Santa remains through January 7');
        assert.equal(await treeElement.isVisible(), true, 'Tree follows the holiday schedule');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        assert.equal(await snow.isVisible(), true, 'Snow remains through January 7');
        await page.clock.setFixedTime(new Date('2027-01-08T12:00:00Z'));
        await open('/');
        assert.equal(await garland.isVisible(), false, 'Holiday garland hides automatically after January 7');
        assert.equal(await santa.isVisible(), false, 'Santa hides after January 7');
        assert.equal(await treeElement.isVisible(), false, 'Tree follows the holiday schedule');
        assert.equal(await snow.isVisible(), false, 'Snow disappears outside the holiday season');
        assert.equal(await snowToggle.isVisible(), false);
        await page.clock.setFixedTime(new Date('2027-07-15T12:00:00Z'));
        await open('/');
        assert.equal(await garland.isVisible(), false, 'Holiday garland stays hidden outside winter');
        assert.equal(await santa.isVisible(), false, 'Santa stays hidden outside winter');
        assert.equal(await treeElement.isVisible(), false, 'Tree follows the holiday schedule');
        assert.equal(await snow.isVisible(), false, 'Snow disappears outside the holiday season');
        assert.equal(await snowToggle.isVisible(), false);
      }
      assert.deepEqual(errors,[],'No uncaught JavaScript errors');
      await page.close();
      console.log(`Browser flow passed at ${width}px.`);
    }
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode=1; });
