// Browser regression for the homepage's below-fold rendering optimization.
// Uses only portfolio routes; external links and services are never requested.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8168';
const engine = process.env.BROWSER_ENGINE === 'webkit' ? webkit : chromium;
const poster = '/assets/images/rag-explorer-poster-optimized.webp';
(async () => {
  const browser = await engine.launch(process.env.CHROMIUM_PATH && engine === chromium
    ? { executablePath: process.env.CHROMIUM_PATH } : {});
  try {
    for (const width of [375, 412, 1440]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 }, hasTouch: width < 600, reducedMotion: 'reduce', deviceScaleFactor: width < 600 ? 1.75 : 1
      });
      const page = await context.newPage();
      const requests = new Set();
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== new URL(base).origin) return route.abort();
        requests.add(url.pathname);
        return route.continue();
      });
      await page.goto(base+'/', {waitUntil:'load'});
      const sections = page.locator('main > .container > .premium-section');
      assert.equal(await sections.count(), 6);
      assert.equal(await page.locator('#wph-videos video[width="1280"][height="720"][preload=none]').count(), 4);
      assert.equal(await page.locator('#wph-videos video[loading=lazy]').count(), 3);
      assert.equal(await page.locator('#wph-videos .wph-featured-video > video').getAttribute('loading'), null);
      const supported=await page.evaluate(()=>CSS.supports('content-visibility','auto') && CSS.supports('contain-intrinsic-block-size','auto 1px'));
      const nativeLazy=await page.evaluate(()=>('loading' in HTMLVideoElement.prototype));
      if(width<600 && supported) assert.equal(await page.locator('#contact').evaluate(e=>getComputedStyle(e).contentVisibility),'auto');
      if(width===1440 && supported) assert.equal(await page.locator('#contact').evaluate(e=>getComputedStyle(e).contentVisibility),'visible');
      // On narrow Chromium viewports the gallery is well below the lazy-load threshold.
      if(width<600 && engine===chromium && nativeLazy) assert.ok(!requests.has(poster),'defer offscreen RAG poster');
      const hero = page.locator('.premium-hero-image');
      const heroImage = hero.locator('img');
      const initialHero = await hero.boundingBox();
      await hero.scrollIntoViewIfNeeded();
      await heroImage.evaluate(e => e.decode());
      const loadedHero = await hero.boundingBox();
      assert.ok(Math.abs(loadedHero.height - initialHero.height) < 1, 'responsive image preserves hero geometry');
      assert.ok(await heroImage.evaluate(e => e.complete && e.naturalWidth > 0), 'hero photo decodes');
      if (width < 600 && engine === chromium) {
        assert.match(await heroImage.evaluate(e => e.currentSrc), /wph-cinematic-poster-mobile\.webp$/);
      }
      await hero.focus();
      assert.equal(await hero.evaluate(e=>document.activeElement===e),true);
      const anchor = page.locator('a[href="#wph-videos"]').first();
      if(await anchor.count()) await anchor.click();
      else await page.goto(base+'/#wph-videos');
      const video = page.locator('#wph-videos video').first();
      await video.scrollIntoViewIfNeeded();
      await page.waitForFunction(()=> {
        const v=document.querySelector('#wph-videos video');
        const r=v.getBoundingClientRect();
        return r.width>0 && Math.abs(r.width/r.height-16/9)<.04;
      });
      const rag = page.locator('#wph-videos video').nth(1);
      await rag.scrollIntoViewIfNeeded();
      if(!requests.has(poster)) await page.waitForRequest(r=>new URL(r.url()).pathname===poster,{timeout:4000});
      await page.waitForFunction(()=>document.querySelector('#wph-videos video[aria-label="WPH RAG Explorer walkthrough"]').getBoundingClientRect().height>0);
      assert.ok(requests.has(poster),'poster loaded when gallery entered');
      // Focus must render the offscreen target and leave keyboard navigation usable.
      const contact = page.locator('#contact a').first();
      await contact.focus();
      assert.equal(await contact.evaluate(e=>document.activeElement===e),true);
      assert.ok(await page.locator('#contact').evaluate(e=>e.getBoundingClientRect().height>0));
      await page.goto(base+'/#contact',{waitUntil:'load'});
      assert.equal(await page.locator('#contact').evaluate(e=>getComputedStyle(e).contentVisibility),'visible');
      assert.ok(await page.locator('#contact').isVisible());
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      console.log(`${process.env.BROWSER_ENGINE||'chromium'} ${width}: lazy media, anchors, focus, geometry PASS`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
