const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const { chromium, webkit } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8168';
const engine = process.env.BROWSER_ENGINE === 'webkit' ? webkit : chromium;
const allPages = [
  'index.html', '404.html', 'academy/index.html', 'assistant/index.html',
  ...fs.readdirSync('pages').filter(name => name.endsWith('.html')).map(name => 'pages/' + name),
  ...fs.readdirSync('projects', { withFileTypes: true }).filter(entry => entry.isDirectory())
    .map(entry => 'projects/' + entry.name + '/index.html').filter(path => fs.existsSync(path))
];
const paths = allPages.map(path => path === 'index.html' ? '/' : '/' + path.replace(/\/index\.html$/, '/'));
const expectedHash = createHash('sha256').update(fs.readFileSync('assets/resume/Tetiana_Kravchuk_Resume.pdf')).digest('hex');
const holidayTime = new Date('2026-12-22T12:00:00Z');
assert.ok(fs.statSync('assets/holiday/christmas-village.mp4').size < 1_000_000, 'Optimized seasonal clip stays below 1 MB');
assert.ok(fs.statSync('assets/holiday/christmas-village-poster.webp').size < 100_000, 'Lightweight static poster');


// Keep the seasonal layout independent of the deferred controls. Delay the
// controller in a real browser and verify that hydration does not move content.
async function verifyFirstPaint(browser) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, reducedMotion: 'no-preference'});
  page.setDefaultTimeout(10_000);
  let release;
  const ready = new Promise(resolve => { release = resolve; });
  try {
    await page.clock.setFixedTime(holidayTime);
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== new URL(base).origin || route.request().resourceType() === 'media') return route.abort();
      if (url.pathname === '/assets/holiday.js') await ready;
      return route.continue();
    });
    const response = await page.goto(new URL('/?utm_source=chatgpt.com', base).href, {waitUntil: 'commit'});
    assert.ok(response.ok());
    const decoration = page.locator('[data-home-village]');
    await decoration.waitFor({state: 'visible'});
    await page.locator('#featured-project').waitFor({state: 'attached'});
    // Some WebKit versions resolve fonts.ready only after deferred scripts.
    // Do not deadlock the deliberately withheld holiday controller.
    await page.evaluate(() => Promise.race([
      document.fonts.ready,
      new Promise(resolve => setTimeout(resolve, 750)),
    ]));
    assert.equal(await page.locator('html').getAttribute('data-home-holiday-season'), '');
    assert.equal(await page.locator('.holiday-village-video').count(), 0);
    assert.equal(await page.locator('.holiday-garland').isVisible(), true);
    assert.equal(await page.locator('.holiday-tree').isVisible(), true);
    assert.equal(await page.locator('.holiday-snowfall').isVisible(), true);
    const measure = () => page.evaluate(() => [...document.querySelectorAll('.holiday-tree-slot, [data-home-village], #featured-project')].map(el => {
      const {top,height} = el.getBoundingClientRect();
      return [top,height];
    }));
    const before = await measure();
    release();
    await page.waitForLoadState('domcontentloaded');
    await page.locator('.holiday-village-video').waitFor({state: 'attached'});
    const after = await measure();
    assert.equal(before.length, 3);
    assert.equal(after.length, 3);
    for (let i=0;i<3;i++) for (let j=0;j<2;j++) assert.ok(Math.abs(before[i][j]-after[i][j])<1, 'Holiday hydration changes reserved geometry');
    assert.equal(await page.locator('.holiday-village').count(), 1);
    assert.equal(await page.locator('.holiday-village-video').getAttribute('src'), null, 'Offscreen village must not load movie');
    assert.equal(new URL(page.url()).search, '');
    for (const [date,season] of [['2027-01-07T12:00:00Z',true],['2027-01-08T12:00:00Z',false],['2027-07-15T12:00:00Z',false]]) {
      await page.clock.setFixedTime(new Date(date));
      await page.goto(new URL('/',base).href);
      assert.equal(await page.locator('.holiday-tree').isVisible(),season,date);
      assert.equal(await decoration.isVisible(),season,date);
      assert.equal(await page.locator('.holiday-village-video').count(),season?1:0,date);
    }
    console.log('Seasonal homepage initial layout, deferred controls and date boundaries: PASS ' + engine.name());
  } finally {
    release();
    await page.close();
  }
}

async function run() {
  const browser = await engine.launch();
  try {
    await verifyFirstPaint(browser);
    // All public portfolio HTML and auxiliary routes at real phone widths;
    // representative desktop paths also cover the legacy corner mascot.
    for (const width of engine === webkit ? [390] : [360, 390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'no-preference' });
      page.setDefaultTimeout(10_000);
      await page.route('**/*', route => {
        const request = route.request();
        return new URL(request.url()).origin === new URL(base).origin && (request.resourceType() !== 'media' || new URL(request.url()).pathname === '/assets/holiday/christmas-village.mp4')
          ? route.continue() : route.abort();
      });
      const errors = [];
      page.on('pageerror', e => { if (/holiday\.js/.test(e.stack || '')) errors.push(e.message); });
      await page.clock.setFixedTime(holidayTime);
      const routes = width === 1280 ? ['/', '/pages/resume.html', '/pages/about.html', '/pages/contact.html', '/projects/wph-ai-platform/', '/projects/ai-agent-evaluation/'] : paths;
      for (const path of routes) {
        const visit = new URL(path, base);
        visit.search = '?keep=a%20b&utm_source=chatgpt.com&utm_source=partner&flag&other=%2B';
        // Academy owns a hash router and normalizes unknown views to #home.
        const anchor = path === '/academy/' ? '#home' : '#url-cleanup-check';
        visit.hash = anchor;
        const response = await page.goto(visit.href, { waitUntil: 'domcontentloaded', timeout: 25_000 });
        assert.ok(response?.ok(), path);
        assert.equal(new URL(page.url()).search, '?keep=a%20b&utm_source=partner&flag&other=%2B', path);
        assert.equal(new URL(page.url()).hash, anchor, path);
        const tree = page.getByRole('link', { name: 'Download my résumé from the Christmas tree' });
        const snow = page.locator('.holiday-snowfall');
        const dock = page.locator('.holiday-site-dock');
        await tree.waitFor({ state: 'visible' });
        await snow.waitFor({ state: 'visible' });
        assert.equal(await tree.count(), 1, path);
        assert.equal(await snow.count(), 1, path);
        const village = page.locator('.holiday-village');
        const lights = path === '/' ? page.locator('.holiday-garland') : page.locator('.holiday-page-lights');
        assert.equal(await village.count(), 1, path);
        const film = village.locator('.holiday-village-video');
        const control = village.locator('.holiday-village-play');
        assert.equal(await film.count(), 1, path);
        assert.equal(await film.getAttribute('aria-hidden'), 'true', path);
        assert.equal(await film.getAttribute('poster'), '/assets/holiday/christmas-village-poster.webp', path);
        assert.equal(await film.getAttribute('data-src'), '/assets/holiday/christmas-village.mp4', path);
        assert.equal(await film.evaluate(el => el.muted && el.loop && el.playsInline && el.preload === 'none'), true, path);
        assert.equal(await village.evaluate(el => {
          const box = el.getBoundingClientRect(), frame = el.querySelector('video').getBoundingClientRect();
          return box.left >= 0 && box.right <= innerWidth && Math.abs(frame.width / frame.height - 16 / 9) < .05 &&
            getComputedStyle(el).pointerEvents === 'none' && getComputedStyle(el.querySelector('video')).objectFit === 'contain';
        }), true, 'Whole movie fits viewport with no crop or click blocking: ' + path);
        assert.equal(await control.evaluate(el => {
          const box = el.getBoundingClientRect();
          return box.height >= 44 && box.width >= 44 && getComputedStyle(el).pointerEvents === 'auto';
        }), true, 'Accessible movie control: ' + path);
        if (path === '/') {
          const art = tree.locator('.holiday-tree-art');
          if (width <= 390) {
            await page.waitForFunction(() => {
              const element = document.querySelector('.holiday-tree-art');
              return getComputedStyle(element).animationPlayState === 'paused';
            });
          }
          await tree.scrollIntoViewIfNeeded();
          await page.waitForFunction(() => getComputedStyle(document.querySelector('.holiday-tree-art')).animationPlayState === 'running');
          await village.scrollIntoViewIfNeeded();
          await page.waitForFunction(() => {
            const video = document.querySelector('.holiday-village-video');
            return !video.paused && video.currentTime > .1 && video.videoWidth === 960 && video.videoHeight === 540;
          }, null, { timeout: 20_000 });
          await control.click();
          assert.equal(await film.evaluate(el => el.paused), true);
          assert.equal(await control.getAttribute('aria-label'), 'Play Christmas village animation');
          await control.click();
          await page.waitForFunction(() => !document.querySelector('.holiday-village-video').paused);
          if (width <= 390) {
            await page.evaluate(() => window.scrollTo({top: document.body.scrollHeight, behavior: 'instant'}));
            await page.waitForFunction(() => document.querySelector('.holiday-tree').classList.contains('is-docked'));
            assert.equal(await art.evaluate(el => getComputedStyle(el).animationPlayState), 'running');
          }
        }
        assert.equal(await lights.isVisible(), true, path);
        assert.equal(await lights.getAttribute('aria-hidden'), 'true', path);
        assert.equal(await lights.evaluate(el => getComputedStyle(el).pointerEvents), 'none', path);
        assert.equal(await tree.getAttribute('href'), '/assets/resume/Tetiana_Kravchuk_Resume.pdf', path);
        assert.notEqual(await tree.getAttribute('download'), null, path);
        assert.equal(await tree.locator('.holiday-ornament').count(), 10, path);
        assert.equal(await snow.getAttribute('aria-hidden'), 'true', path);
        assert.equal(await snow.locator('.holiday-flake:visible').count(), width <= 480 ? 10 : 24, path);
        assert.equal(await snow.evaluate(el => {
          const r = el.getBoundingClientRect();
          return getComputedStyle(el).pointerEvents === 'none' && r.left === 0 && r.top === 0 &&
            Math.abs(r.right - innerWidth) < 1 && Math.abs(r.bottom - innerHeight) < 1;
        }), true, 'Snow bounds and click-through: ' + path);
        if (path !== '/') {
          assert.equal(await dock.isVisible(), true, path);
          assert.equal(await dock.evaluate(el => {
            const r = el.getBoundingClientRect();
            return getComputedStyle(el).position === 'fixed' && r.left >= 0 && r.right <= innerWidth &&
              r.top >= 0 && r.bottom <= innerHeight && r.width <= (innerWidth <= 480 ? 96 : 150) &&
              r.height <= 145;
          }), true, 'Compact dock inside viewport: ' + path);
          assert.equal(await tree.evaluate(el => {
            const r = el.getBoundingClientRect();
            const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return r.height >= 44 && el.contains(hit);
          }), true, 'Tree can be tapped without overlays: ' + path);
          assert.equal(await dock.evaluate(el => {
            const cat = document.querySelector('.cat-corner-right');
            if (!cat || getComputedStyle(cat).display === 'none') return true;
            const a = el.getBoundingClientRect(), b = cat.getBoundingClientRect();
            return a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
          }), true, 'Mascot and tree do not overlap: ' + path);
        }
        const withDecorations = await page.evaluate(() => document.documentElement.scrollWidth);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        assert.equal(await snow.isVisible(), false, path);
        assert.equal(await lights.locator('.holiday-strand i').first().evaluate(el => getComputedStyle(el).animationName), 'none', path);
        assert.equal(await village.isVisible(), true, path);
        await page.waitForFunction(() => document.querySelector('.holiday-village-video').paused);
        assert.equal(await film.evaluate(el => el.paused), true, path);
        assert.equal(await tree.locator('.holiday-tree-art').evaluate(el => getComputedStyle(el).animationName), 'none', path);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), withDecorations, 'No width change from snow: ' + path);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      }
      if (width === 390) {
        // Pause/resume propagates across page navigation. Verify the real PDF
        // and keep navigation/UI controls usable with the holiday layer.
        await page.goto(new URL('/pages/resume.html', base).href);
        const pause = page.getByRole('button', { name: 'Pause snow', exact: true });
        await pause.click();
        await page.goto(new URL('/projects/wph-ai-platform/', base).href);
        assert.equal(await page.getByRole('button', { name: 'Resume snow', exact: true }).isVisible(), true);
        assert.equal(await page.locator('.holiday-snowfall').getAttribute('data-paused'), '');
        await page.getByRole('button', { name: 'Resume snow', exact: true }).click();
        const tree = page.getByRole('link', { name: 'Download my résumé from the Christmas tree' });
        const [download] = await Promise.all([page.waitForEvent('download'), tree.click()]);
        assert.equal(download.suggestedFilename(), 'Tetiana_Kravchuk_Resume.pdf');
        assert.equal(createHash('sha256').update(fs.readFileSync(await download.path())).digest('hex'), expectedHash);
        await page.getByRole('button', { name: 'Hide floating Christmas tree' }).click();
        assert.equal(await tree.isVisible(), false);
        assert.equal(await page.getByRole('button', { name: 'Pause snow', exact: true }).isVisible(), true);
        for (const [date,visible] of [['2027-01-07T12:00:00Z',true],['2027-01-08T12:00:00Z',false],['2027-07-15T12:00:00Z',false]]) {
          await page.clock.setFixedTime(new Date(date));
          await page.goto(new URL('/pages/contact.html?utm_source=chatgpt.com', base).href);
          assert.equal(new URL(page.url()).search, '', 'URL cleanup works year-round: ' + date);
          assert.equal(await page.locator('.holiday-site-dock').isVisible(), visible, date);
          assert.equal(await page.locator('.holiday-snowfall').isVisible(), visible, date);
          assert.equal(await page.locator('.holiday-village').isVisible(), visible, date);
          assert.equal(await page.locator('.holiday-page-lights').isVisible(), visible, date);
        }
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log('Site-wide holiday checks passed: ' + engine.name() + ' ' + width + 'px, ' + routes.length + ' routes.');
    }
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
