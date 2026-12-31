const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const dir=process.argv[2]||'details-screenshots';
const baseline=process.argv.includes('--baseline');
const base='http://localhost:4176/';
async function visiblePair(page,selector){
 return page.evaluate(selector=>{
  const stage=document.querySelector('.map-stage').getBoundingClientRect();
  for(let y=Math.max(0,stage.top+8);y<Math.min(innerHeight,stage.bottom)-8;y+=6){
   for(let x=Math.max(0,stage.left+8);x<Math.min(innerWidth,stage.right)-24;x+=6){
    const a=document.elementFromPoint(x,y),b=document.elementFromPoint(x+18,y);
    if(a&&a===b&&a.matches(selector))return {x,y};
   }
  }
  return null;
 },selector);
}
async function getSelection(page){return page.locator('.breadcrumb-pill').innerText();}
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 fs.mkdirSync(dir,{recursive:true});
 const results={baseline};
 try {
 for(const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},colorScheme:'light',serviceWorkers:'block'});
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.goto(base);
  await page.locator('.map-svg path.state-path').first().waitFor();
  await page.locator('.reporting-periods').waitFor({state:'attached'});
  await page.waitForTimeout(500);
  await page.screenshot({path:dir+'/india-'+width+'x'+height+'.png'});
  if(width===390){
   await page.getByRole('button',{name:'Expand statistics'}).click();
   await page.waitForTimeout(300);
   await page.screenshot({path:dir+'/india-panel-'+width+'x'+height+'.png'});
   if(!baseline){
    const chipPage=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
    await chipPage.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
    await chipPage.goto(base+'#compare=KA-41,KA-05,MH-12');
    await chipPage.locator('.compare-chip').first().waitFor();
    await chipPage.waitForFunction(()=>document.querySelector('.workspace')?.dataset.sheetLevel==='2');
    await chipPage.waitForTimeout(350);
    await chipPage.locator('.compare-chip').first().scrollIntoViewIfNeeded();
    assert(await chipPage.locator('.compare-chip').evaluateAll(els=>els.every(e=>{let a=e.querySelector('.compare-code').getBoundingClientRect(),b=e.querySelector('button').getBoundingClientRect();return Math.abs(a.y+a.height/2-b.y-b.height/2)<2&&b.width>=44})));
    await chipPage.screenshot({path:dir+'/mobile-compare-'+width+'x'+height+'.png'});
    await chipPage.close();
   }
  }
  await page.goto(base+'#KA');
  if(width===390&&await page.locator('.workspace').getAttribute('data-sheet-level')==='2') await page.getByRole('button',{name:'Collapse statistics'}).click();
  await page.locator('.state-path.selected').waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({path:dir+'/karnataka-'+width+'x'+height+'.png'});
  if(!baseline&&width===390){
   const ladakhPage=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
   await ladakhPage.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   await ladakhPage.goto(base);await ladakhPage.locator('[data-state-code=LA]').waitFor();await ladakhPage.waitForTimeout(350);
   const la=await ladakhPage.locator('[data-state-code=LA]').boundingBox(), chips=await ladakhPage.locator('.metric-tabs').boundingBox();
   assert(la.y>=chips.y+chips.height,'Mobile Ladakh must be below metric chips');await ladakhPage.close();
   assert(await page.locator('.map-overlay-top .breadcrumb-btn').evaluateAll(els=>els.every(e=>e.getBoundingClientRect().height>=44)));
  }
  if(width===1440){
    // Actual pointer hit testing: find a visible neighbouring state, not a synthetic click.
    const target=await visiblePair(page,'.state-path:not(.selected)');
    assert(target,'Adjacent state must be visible for this test');
    const before=await getSelection(page);
    await page.mouse.click(target.x,target.y); await page.waitForTimeout(300);
    results.neighbour={before,after:await getSelection(page)};
    if(!baseline) assert.equal(results.neighbour.after,before);
    await page.screenshot({path:dir+'/neighbour-click-1440x900.png'});
    await page.goto(base);
    await page.locator('.legend-card').waitFor();
    await page.waitForTimeout(300);
    const point=await visiblePair(page,'.state-path');
    assert(point,'Visible state for drag');
    const dragBefore=await getSelection(page);
    await page.mouse.move(point.x,point.y); await page.mouse.down();
    await page.mouse.move(point.x+18,point.y,{steps:6});await page.mouse.up();await page.waitForTimeout(250);
    results.drag={before:dragBefore,after:await getSelection(page),distancePx:18};
    if(!baseline) assert.equal(results.drag.after,dragBefore);
    await page.screenshot({path:dir+'/drag-result-1440x900.png'});
    if(!baseline){
      const handle=page.getByRole('separator',{name:'Resize details panel'});
      assert.equal(Number(await handle.getAttribute('aria-valuenow')),576);
      const box=await handle.boundingBox();
      await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
      await page.mouse.move(box.x-105,box.y+box.height/2,{steps:8});await page.mouse.up();
      assert(Number(await handle.getAttribute('aria-valuenow'))>=675);
      const saved=Number(await handle.getAttribute('aria-valuenow'));
      await page.reload();await handle.waitFor();assert.equal(Number(await handle.getAttribute('aria-valuenow')),saved);
      await handle.focus();await page.keyboard.press('End');assert.equal(Number(await handle.getAttribute('aria-valuenow')),792);
      await page.keyboard.press('Home');assert.equal(Number(await handle.getAttribute('aria-valuenow')),380);
      await page.keyboard.press('ArrowLeft');assert.equal(Number(await handle.getAttribute('aria-valuenow')),404);
      await handle.dblclick();assert.equal(Number(await handle.getAttribute('aria-valuenow')),576);
      await page.locator('.state-path').first().waitFor();await page.waitForTimeout(250);
      const ladakh=await page.locator('[data-state-code="LA"]').boundingBox();
      const chips=await page.locator('.metric-tabs').boundingBox();
      assert(ladakh.y>=chips.y+chips.height,'Ladakh must be fully below metric chips');
      await page.getByRole('button',{name:'Zoom in',exact:true}).click();
      const zoomPoint=await visiblePair(page,'.state-path');assert(zoomPoint);
      await page.mouse.move(zoomPoint.x,zoomPoint.y);await page.mouse.down();await page.mouse.move(zoomPoint.x+18,zoomPoint.y,{steps:6});await page.mouse.up();
      assert.equal(await getSelection(page),dragBefore);
      await page.mouse.wheel(0,-100);await page.waitForTimeout(200);assert.equal(await getSelection(page),dragBefore);
      await page.getByRole('button',{name:'Reset map view'}).click();
      const click=await visiblePair(page,'.state-path');assert(click);
      await page.mouse.click(click.x,click.y);await page.locator('.state-path.selected').waitFor();assert.notEqual(await getSelection(page),dragBefore);
      results.resize={default:576,dragged:saved,min:380,max:792,keyboard:true,persistent:true,doubleClickReset:true};
      results.zoomAndWheel='No selection change; normal click selects';
      await page.goto(base);
      await page.locator('.story-headline').waitFor();
      assert.match(await page.locator('.story-headline').innerText(),/new vehicle registrations in India/);
      assert.equal(await page.locator('.story-ranking li').count(),5);
      assert.equal(await page.locator('.story-more').evaluate(e=>e.open),false);
      await page.locator('.story-ranking li').first().scrollIntoViewIfNeeded();
      await page.screenshot({path:dir+'/india-ranking-1440x900.png'});
      await page.locator('.story-more summary').click();
      assert.match(await page.locator('.story-population').innerText(),/New registrations per 1,000/);
      await page.getByRole('button',{name:'Active Fleet',exact:true}).click();
      assert.match(await page.locator('.story-headline').innerText(),/active vehicles/);
      assert.match(await page.locator('.story-population').innerText(),/Active fleet per 1,000/);
      await page.goto(base+'#KA');await page.locator('.story-ranking li').first().waitFor();
      assert.equal(await page.locator('.story-ranking li').count(),5);
      await page.getByRole('button',{name:'Full ranking'}).click();
      await page.locator('#full-ranking').waitFor();assert(await page.locator('#full-ranking li').count()>5);
      await page.goto(base+'#KA-07');await page.locator('.story-headline').getByText(/new vehicle registrations/).waitFor();
      assert.match(await page.locator('.story-headline').innerText(),/KA-07/);
    }
  }
  await page.close();
 }
 fs.writeFileSync(dir+'/interaction-results.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify(results,null,2));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
