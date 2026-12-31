const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const output = 'phase1-screenshots';
  fs.mkdirSync(output, { recursive: true });
  const data = [];
  try {
    for (const [width, height] of [[390,844],[1440,900]]) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme: 'light' });
      await page.route('**/*', r => r.request().url().startsWith('http://localhost:4176/') ? r.continue() : r.abort());
      for (const [name, hash] of [['india',''],['karnataka','#KA']]) {
        await page.goto('http://localhost:4176/?view='+name+hash);
        await page.evaluate(()=>window.scrollTo(0,0));
        await page.locator('.map-source-strip').waitFor();
        await page.locator('.legend-dot').first().waitFor();
        await page.locator('.map-svg path').first().waitFor({state:'attached'});
        await page.waitForTimeout(400);
        const info = await page.evaluate(() => {
          const rect = el => el ? (({x,y,width,height})=>({x,y,width,height}))(el.getBoundingClientRect()) : null;
          return { legend: document.querySelector('.legend-card')?.innerText, period: document.querySelector('.seg-btn.active')?.innerText,
            colors: [...document.querySelectorAll('.legend-dot')].slice(0,6).map(el=>[el.parentElement.textContent,getComputedStyle(el).backgroundColor]),
            flag: rect(document.querySelector('.map-vernacular-badge')), caption: rect(document.querySelector('.ut-strip')),
            source: rect(document.querySelector('.map-source-strip')) };
        });
        data.push({width,height,name,...info});
        console.log(JSON.stringify(data.at(-1)));
        await page.screenshot({path:output+'/'+name+'-'+width+'x'+height+'.png'});
        if(width===390) {
          await page.locator('.legend-dot').first().scrollIntoViewIfNeeded();
          await page.screenshot({path:output+'/'+name+'-stats-'+width+'x'+height+'.png'});
        }
      }
      await page.close();
    }
    fs.writeFileSync(output+'/observations.json',JSON.stringify(data,null,2));
    const india = data.find(x=>x.name==='india'&&x.width===1440);
    const ka = data.find(x=>x.name==='karnataka'&&x.width===1440);
    const intersects = (a,b) => a && b && a.x<b.x+b.width && a.x+a.width>b.x && a.y<b.y+b.height && a.y+a.height>b.y;
    const ev = x=>x.colors.find(([label])=>label.includes('Electric'))?.[1];
    if(process.env.PHASE1_BASELINE==='1') {
      assert.match(india.legend,/Total Active Vehicles/);
      assert.match(india.period,/YTD/);
      assert.notEqual(ev(india),ev(ka));
      assert(intersects(ka.flag,ka.caption)||intersects(ka.flag,ka.source),'Karnataka flag overlaps lower map overlays');
      console.log('All three baseline issues reproduced.');
    } else {
      assert.match(india.legend,/YTD/);
      assert.match(india.period,/YTD/);
      assert.equal(ev(india),ev(ka));
      assert.deepEqual(india.colors,ka.colors);
      assert(!intersects(ka.flag,ka.caption)&&!intersects(ka.flag,ka.source),'Karnataka flag must not overlap lower map overlays');
      console.log('All three Phase 1 fixes verified.');
      const page = await browser.newPage({viewport:{width:1440,height:900},colorScheme:'dark'});
      await page.route('**/*',r=>r.request().url().startsWith('http://localhost:4176/')?r.continue():r.abort());
      const base='http://localhost:4176/';
      await page.goto(base);
      await page.locator('.legend-card').waitFor();
      const label=()=>page.locator('.legend-card').innerText();
      const activePeriod=()=>page.locator('.seg-btn.active').first().innerText();
      const colors=()=>page.locator('.legend-dot').evaluateAll(els=>els.slice(0,6).map(el=>getComputedStyle(el).backgroundColor));
      await page.locator('.legend-dot').first().waitFor();
      const darkIndia=await colors();
      assert.deepEqual(darkIndia,india.colors.map(x=>x[1]),'Fuel colors fixed in dark mode as well');
      await page.getByRole('button',{name:'Active Fleet',exact:true}).click();
      assert.match(await label(),/Total Active Vehicles/);
      assert.equal(await activePeriod(),'Active Fleet');
      assert.match(page.url(),/#\?year=active/);
      await page.getByRole('tab',{name:'EV %',exact:true}).click();
      assert.match(await label(),/Electric Share.*Total Active Vehicles/);
      await page.getByRole('button',{name:/^2026 YTD$/}).click();
      assert.match(await label(),/Electric Share.*2026 YTD/);
      await page.goBack();
      assert.equal(await activePeriod(),'Active Fleet');
      await page.goto(base+'#?metric=prev');
      await page.waitForFunction(()=>document.querySelector('.legend-card')?.textContent.includes('2025'));
      assert.equal(await activePeriod(),'2025');
      await page.goto(base+'#KA?year=active');
      await page.waitForFunction(()=>document.querySelector('.seg-btn.active')?.textContent==='Active Fleet');
      await page.getByRole('button',{name:'2026 YTD',exact:true}).click();
      assert.deepEqual(await colors(),darkIndia);
      await page.goto(base+'#?year=2024');
      await page.waitForFunction(()=>document.querySelector('.legend-card')?.textContent.includes('2024'));
      assert.equal(await page.getByLabel('Select specific year').inputValue(),'year:2024');
      await page.goto(base+'#?year=1900');
      await page.waitForFunction(()=>document.querySelector('.legend-card')?.textContent.includes('Data unavailable'));
      await page.close();
      console.log('Period changes, legacy links, browser history, unavailable years and dark-mode colours verified.');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
