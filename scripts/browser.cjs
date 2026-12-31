const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const [width, height] of [[360,800],[390,844],[430,932],[768,1024],[1366,768],[1920,1080]]) {
      for (const colorScheme of ['light','dark']) {
        const page = await browser.newPage({viewport:{width,height}, colorScheme,serviceWorkers:'block'});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', route => route.request().url().startsWith('http://localhost:4176/') ? route.continue() : route.abort());
        await page.goto('http://localhost:4176/#compare=KA-41,KA-05');
        await page.locator('table').getByText(/\d+\.\d+%/).first().waitFor({timeout:8000});
        assert.equal(await page.locator('table').getByText('n/a',{exact:true}).count(),0);
        assert.equal((await page.locator('.brand-title').innerText()).toLowerCase(),'rto atlas');
        assert.match(await page.title(), /RTO Atlas/);
        assert(!((await page.locator('body').innerText()).includes('Vahan Atlas')));
        const sourceStrip=page.locator('.map-source-strip');
        await sourceStrip.waitFor({state:'visible',timeout:5000});
        if(width<=960) await sourceStrip.evaluate(el=>el.open=true);
        assert.match(await sourceStrip.innerText(),/30 Nov 2026.*30 Dec 2026/);
        assert.match(await sourceStrip.getByRole('link',{name:'Survey of India, Government of India'}).getAttribute('href'),/^https:\/\/surveyofindia\.gov\.in\/pages\/administrative-boundary-data-base-abdb-/);
        if(width<=960) await sourceStrip.evaluate(el=>el.open=false);
        assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1), 'Overflow at '+width);
        await page.locator('#universal-search').fill('KA1');
        await page.getByRole('option').first().waitFor({timeout:3000});
        assert.match(await page.getByRole('option').first().innerText(), /KA-01/);
        if(width===390 || width===1920) {
          await page.goto('http://localhost:4176/#KA-07');
          const mapFrame = page.locator('.map-embed-frame');
          await mapFrame.waitFor({state:'attached',timeout:5000});
          assert.match(await mapFrame.getAttribute('src'),/^https:\/\/maps\.google\.com\/maps\?q=/);
          assert.match(await page.getByRole('link',{name:'Open in Google Maps'}).getAttribute('href'),/query_place_id=ChIJf4TF5FzwrTsRo9kBuPyH92Q/);
          await page.getByText('08152-222039').waitFor({timeout:5000});
          assert.match(await page.title(), /KA-07.*\| RTO Atlas/);
          await page.getByRole('button',{name:/KA-07 Kolar/}).first().waitFor({timeout:5000});
          await page.goto('http://localhost:4176/#MH-04');
          await page.locator('.map-embed-frame').waitFor({state:'attached',timeout:5000});
          assert.match(decodeURIComponent(await page.locator('.map-embed-frame').getAttribute('src')),/MH-04/);
          const fallbackUrl=await page.getByRole('link',{name:'Open in Google Maps'}).getAttribute('href');
          assert.match(decodeURIComponent(fallbackUrl),/MH-04/);
          assert(!fallbackUrl.includes('query_place_id='));
          await page.goto('http://localhost:4176/#coverage');
          await page.getByLabel('Find state in coverage').fill('Karnataka');
          await page.getByRole('button',{name:/Karnataka.*\d+ \/ \d+/}).first().waitFor({timeout:4000});
          await page.goto('http://localhost:4176/#compare=KA-06,KA-07?year=5y');
          await page.getByLabel('Comparison gaps').waitFor({timeout:4000});
          await page.locator('table').getByText(/\d+\.\d+%/).first().waitFor({timeout:4000});
        }
        if (width===1366 && colorScheme==='light') {
          const base='http://localhost:4176/';
          await page.goto(base+'#HP-01');
          await page.getByText('Code not found:',{exact:true}).waitFor({timeout:5000});
          await page.evaluate(()=>localStorage.setItem('rto_explorer_proxy_url',location.origin+'/test-proxy'));
          const requests=[];
          await page.route('**/test-proxy/**',async route=>{
            const url=new URL(route.request().url());
            requests.push(url.pathname);
            if(url.pathname.endsWith('/health')) return route.fulfill({json:{ok:true}});
            return route.fulfill({status:503,json:{error:'offline'}});
          });
          const loaded = page.waitForResponse(r=>r.url().includes('/rtos/KA-41.json'),{timeout:6000});
          await page.goto(base+'?test=1#KA-41');
          const refresh=page.getByRole('button',{name:'Refresh data'});
          await loaded;
          await refresh.click();
          await page.getByText(/KA-41 update failed/).waitFor({timeout:5000});
          assert(requests.includes('/test-proxy/api/state-summary'));
          assert(!requests.includes('/test-proxy/api/count'));
          let release;
          const hold=new Promise(resolve=>{release=resolve;});
          await page.route('**/test-proxy/api/state-summary*',async route=>{
            await hold;
            await route.fulfill({json:{total:9876543,series:[]}}).catch(()=>{});
          });
          const started=page.waitForRequest('**/test-proxy/api/state-summary*');
          await refresh.click();
          await started;
          await page.goto(base+'?test=1#KA-05');
          await page.getByText(/Bengaluru South/).first().waitFor({timeout:5000});
          release();
          await page.waitForLoadState('networkidle');
          assert(!((await page.locator('body').innerText()).includes('98,76,543')));
        }
        await page.goto('http://localhost:4176/sources.html');
        await page.getByRole('heading',{level:1}).waitFor({timeout:4000});
        assert.match(await page.title(), /RTO Atlas/);
        assert.equal(await page.getByRole('link',{name:'← RTO Atlas'}).count(),1);
        assert(!((await page.locator('body').innerText()).includes('Vahan Atlas')));
        const indiaSource=page.locator('#india-map');
        assert.match(await indiaSource.innerText(),/6 May 2026/);
        assert.match(await indiaSource.innerText(),/17 November 2026/);
        assert.match(await indiaSource.innerText(),/30 November 2026/);
        assert.match(await indiaSource.innerText(),/30 December 2026/);
        assert.equal(await indiaSource.getByRole('link',{name:/Actual state, district and subdistrict boundary dataset/}).getAttribute('href'),'https://surveyofindia.gov.in/documents/State_District_Subdistrict_PAN%20INDIA.rar');
        assert.equal(await indiaSource.getByRole('link',{name:/Government metadata/}).getAttribute('href'),'https://surveyofindia.gov.in/documents/Metadata_ABDB.zip');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1));
        assert.deepEqual(errors, []);
        await page.close();
      }
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
