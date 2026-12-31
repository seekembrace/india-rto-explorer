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
        await page.goto('http://localhost:4176/'+hash);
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
      assert(!intersects(ka.flag,ka.caption)&&!intersects(ka.flag,ka.source),'Karnataka flag must not overlap lower map overlays');
      console.log('All three Phase 1 fixes verified.');
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
