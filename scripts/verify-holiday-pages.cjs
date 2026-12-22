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

async function run() {
  const browser = await engine.launch();
  try {
    // All public portfolio HTML and auxiliary routes at real phone widths;
    // representative desktop paths also cover the legacy corner mascot.
    for (const width of engine === webkit ? [390] : [360, 390, 1280]) {
      const page = await browser.newPage({ viewport: { width, height: 844 }, reducedMotion: 'no-preference' });
      page.setDefaultTimeout(10_000);
      await page.route('**/*', route => {
        const request = route.request();
        return new URL(request.url()).origin === new URL(base).origin && request.resourceType() !== 'media'
          ? route.continue() : route.abort();
      });
      const errors = [];
      page.on('pageerror', e => { if (/holiday\.js/.test(e.stack || '')) errors.push(e.message); });
      await page.clock.setFixedTime(holidayTime);
      const routes = width === 1280 ? ['/', '/pages/resume.html', '/pages/about.html', '/pages/contact.html', '/projects/wph-ai-platform/', '/projects/ai-agent-evaluation/'] : paths;
      for (const path of routes) {
        const response = await page.goto(new URL(path, base).href, { waitUntil: 'domcontentloaded', timeout: 25_000 });
        assert.ok(response?.ok(), path);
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
        assert.equal(await village.getAttribute('aria-hidden'), 'true', path);
        assert.equal(await village.locator('.village-house:visible').count(), width <= 720 ? 3 : 5, path);
        const flight = village.locator('.village-flight-track');
        assert.equal(await flight.count(), 1, path);
        assert.equal(await flight.getAttribute('aria-hidden'), 'true', path);
        assert.equal(await flight.locator('.village-reindeer').count(), 2, path);
        assert.equal(await flight.locator('.village-gift').count(), 3, path);
        assert.equal(await flight.locator('.village-santa').isVisible(), true, path);
        assert.equal(await flight.evaluate(el => getComputedStyle(el).animationName),
          width <= 720 ? 'village-sleigh-mobile' : 'village-sleigh-flight', path);
        assert.equal(await flight.evaluate(el => {
          const art = el.querySelector('.village-flight-art').getBoundingClientRect();
          const scene = el.closest('.holiday-village').getBoundingClientRect();
          const roof = el.closest('.holiday-village').querySelector('.village-house-chapel .village-roof-snow').getBoundingClientRect();
          return art.width <= scene.width && art.bottom < roof.top &&
            getComputedStyle(el).pointerEvents === 'none';
        }), true, 'Sleigh fits sky lane and does not block content: ' + path);
        for (const house of await village.locator('.village-house:visible').all()) {
          assert.equal(await house.locator('.village-window:visible').count(), 4, path);
          assert.equal(await house.locator('.village-roof-snow').isVisible(), true, path);
          assert.equal(await house.locator('.village-attic').isVisible(), true, path);
          assert.equal(await house.locator('.village-door b').isVisible(), true, path);
          assert.equal(await house.locator('.village-smoke i').count(), 3, path);
          assert.equal(await house.locator('.village-smoke i:visible').count(), width <= 720 ? 2 : 3, path);
          assert.equal(await house.locator('.village-smoke i').first().evaluate(el =>
            getComputedStyle(el).animationName), width <= 720 ? 'village-smoke-drift-mobile' : 'village-smoke-drift', path);
          assert.equal(await house.locator('.village-window').first().evaluate(el =>
            getComputedStyle(el, '::before').animationName), 'village-window-glow', path);
          assert.equal(await house.locator('.village-chimney').evaluate(el => {
            const chimney = el.getBoundingClientRect(), scene = el.closest('.holiday-village').getBoundingClientRect();
            return chimney.top - scene.top >= (innerWidth <= 720 ? 34 : 43);
          }), true, 'Chimney has smoke headroom: ' + path);
        }
        assert.equal(await village.evaluate(el => {
          const box = el.getBoundingClientRect();
          return box.left >= 0 && box.right <= innerWidth && box.height > 100 &&
            getComputedStyle(el).pointerEvents === 'none';
        }), true, 'Village fits viewport without blocking content: ' + path);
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
        assert.equal(await flight.evaluate(el => getComputedStyle(el).animationName), 'none', path);
        assert.equal(await flight.locator('.reindeer-leg').first().evaluate(el => getComputedStyle(el).animationName), 'none', path);
        assert.equal(await flight.evaluate(el => {
          const art = el.querySelector('.village-flight-art').getBoundingClientRect();
          const scene = el.closest('.holiday-village').getBoundingClientRect();
          return art.left >= scene.left && art.right <= scene.right;
        }), true, 'Static sleigh fits reduced-motion viewport: ' + path);
        assert.equal(await village.locator('.village-house:visible .village-smoke i').first().evaluate(el =>
          getComputedStyle(el).animationName), 'none', path);
        assert.equal(await village.locator('.village-house:visible .village-window').first().evaluate(el =>
          getComputedStyle(el, '::before').animationName), 'none', path);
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
          await page.goto(new URL('/pages/contact.html', base).href);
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
