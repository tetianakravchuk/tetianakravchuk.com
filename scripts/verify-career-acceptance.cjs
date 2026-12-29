const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium, webkit } = require('playwright');
const axe = require('axe-core');
const base = process.argv[2] || 'http://127.0.0.1:8168';
const origin = new URL(base).origin;
const engine = process.env.BROWSER_ENGINE === 'webkit' ? webkit : chromium;
const routes = [
  '/', '/404.html', '/assistant/',
  ...fs.readdirSync('pages').filter(name => name.endsWith('.html')).map(name=>'/pages/'+name),
  ...fs.readdirSync('projects',{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync('projects/'+d.name+'/index.html')).map(d=>'/projects/'+d.name+'/')
];
const widths = engine === webkit ? [390] : [320,375,390,430,768,1024,1440,1920];
const auditWidths = engine === webkit ? [390] : [390,1440];
const diagnostics = [];
async function run() {
  const browser = await engine.launch();
  try {
    for (const width of widths) {
      const context = await browser.newContext({viewport:{width,height:width<768?844:960}, reducedMotion:'reduce', hasTouch:width<768});
      await context.route('**/*',route=>new URL(route.request().url()).origin===origin && route.request().resourceType()!=='media' ? route.continue() : route.abort());
      const page=await context.newPage();
      await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'));
      for (const route of routes) {
        const errors=[];
        const onError = error => errors.push(error.message);
        page.on('pageerror',onError);
        try {
          const response=await page.goto(new URL(route,base).href,{waitUntil:'domcontentloaded',timeout:25_000});
          assert.ok(response?.ok(), route);
          await page.locator('main h1').first().waitFor({state:'visible',timeout:10_000});
          const dimensions = await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
          assert.equal(dimensions.width,width,'viewport mismatch');
          assert.ok(dimensions.scroll<=width+1,'horizontal overflow: '+JSON.stringify(dimensions));
          assert.equal(await page.locator('main h1').count(),1);
          if (route === '/projects/wph-ai-platform/') {
            const map = page.locator('.premium-static-map img');
            await map.scrollIntoViewIfNeeded();
            const mobile = width <= 600;
            const expectedSource = '/assets/images/wph-architecture' + (mobile ? '-mobile' : '') + '.svg';
            // The selected lazy picture source is assigned asynchronously after
            // the first intersection. Wait for the actual decoded image, not
            // merely the placeholder element, before measuring.
            await page.waitForFunction(expected => {
              const el = document.querySelector('.premium-static-map img');
              return el?.complete && el.naturalWidth > 0 &&
                new URL(el.currentSrc).pathname === expected;
            }, expectedSource, {timeout: 10_000});
            await map.evaluate(el => el.decode());
            const dimensions = await map.evaluate(el => ({
              src: new URL(el.currentSrc).pathname,
              width: el.getBoundingClientRect().width,
              height: el.getBoundingClientRect().height,
              naturalWidth: el.naturalWidth,
              naturalHeight: el.naturalHeight,
            }));
            assert.equal(dimensions.src, expectedSource);
            assert.ok(dimensions.width <= width && dimensions.width > 0);
            assert.ok(Math.abs(dimensions.height / dimensions.width - (mobile ? 1195 / 400 : 620 / 1200)) < .02,
              'Architecture diagram retains its native aspect ratio');
            // Measure the actual SVG glyph bounds in both rendering engines.
            // Each title and body line must stay inside its own card.
            if (width === 390 || width === 1440) {
              const diagram = await context.newPage();
              try {
                for (const filename of ['wph-architecture.svg','wph-architecture-mobile.svg']) {
                  const result = await diagram.goto(new URL('/assets/images/' + filename, base).href);
                  assert.ok(result.ok(), filename);
                  const boxes = await diagram.evaluate(() => [...document.querySelectorAll('.node')].map(node => {
                    const rect = node.querySelector('rect').getBBox();
                    return [...node.querySelectorAll('text')].map(text => {
                      const bounds = text.getBBox();
                      return { label: text.textContent,
                        inside: bounds.x >= rect.x + 8 && bounds.y >= rect.y + 7 &&
                          bounds.x + bounds.width <= rect.x + rect.width - 8 &&
                          bounds.y + bounds.height <= rect.y + rect.height - 7 };
                    });
                  }));
                  assert.equal(boxes.length, 7, filename);
                  assert.deepEqual(boxes.flat().filter(x => !x.inside), [], filename + ' has overflowing labels');
                }
              } finally { await diagram.close(); }
            }
            await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
          }
          if (await page.locator('[data-menu-toggle]').count()===1 && width<768) {
            const toggle=page.locator('[data-menu-toggle]');
            if(await toggle.isVisible()) {
              await toggle.click();
              assert.equal(await toggle.getAttribute('aria-expanded'),'true');
              await page.keyboard.press('Escape');
              assert.equal(await toggle.getAttribute('aria-expanded'),'false');
            }
          }
          if (auditWidths.includes(width)) {
            await page.evaluate(axe.source);
            const results=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
            const failures=results.violations.map(x=>({id:x.id,impact:x.impact,help:x.help,nodes:x.nodes.map(n=>n.target)}));
            if (failures.length) diagnostics.push({route,width,kind:'accessibility',failures});
          }
          if(errors.length) diagnostics.push({route,width,kind:'pageerror',errors});
        } catch(e) {
          diagnostics.push({route,width,kind:'browser',error:e.message});
        } finally { page.off('pageerror',onError); }
      }
      // Contact form invalid input must remain local; prevent any external request.
      await page.goto(new URL('/pages/contact.html',base).href);
      const honeypot=page.locator('input[name="botcheck"]');
      assert.equal(await honeypot.isVisible(),false);
      await page.getByRole('button',{name:'Send message'}).click();
      assert.equal(await page.locator('input[name="name"]').evaluate(el=>el.validity.valid),false);
      await context.close();
      console.log(engine.name(),width,'px:',routes.length,'routes checked');
    }
  } finally { await browser.close(); }
  const file='career-acceptance-'+engine.name()+'.json';
  fs.writeFileSync(file,JSON.stringify({engine:engine.name(),widths,routes,diagnostics},null,2));
  assert.deepEqual(diagnostics,[],file+' contains layout, accessibility or runtime failures');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
