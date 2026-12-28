const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const [width, height] of [[360,800],[390,844],[430,932],[768,1024],[1366,768],[1920,1080]]) {
      for (const colorScheme of ['light','dark']) {
        const page = await browser.newPage({viewport:{width,height}, colorScheme});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', route => route.request().url().startsWith('http://localhost:4176/') ? route.continue() : route.abort());
        await page.goto('http://localhost:4176/#compare=KA-41,KA-05');
        await page.locator('table').getByText(/\d+\.\d+%/).first().waitFor({timeout:8000});
        assert.equal(await page.locator('table').getByText('n/a',{exact:true}).count(),0);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1), 'Overflow at '+width);
        await page.locator('#universal-search').fill('KA1');
        await page.getByRole('option').first().waitFor({timeout:3000});
        assert.match(await page.getByRole('option').first().innerText(), /KA-01/);
        assert.deepEqual(errors, []);
        await page.close();
      }
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
