import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {read, count} from './recovery.mjs';
import {FUEL_KEYS, CLASS_KEYS} from './classify.mjs';

const codes = 'AN AR AS AP BR CG DD CH DL GA GJ HP HR JK JH KA KL LA ML MN MH LD NL MP MZ OD RJ PB PY SK TN UK TR TS UP WB'.split(' ').sort();
const metrics = ['totalActive','ytdCount','prevYearCount','fiveYearCount'];
export function checks(x,year,id,deep) {
  assert.equal(x.ytdYear,year,id);
  assert.equal(x.prevYear,year-1,id);
  assert.deepEqual(x.fiveYearRange,[year-4,year],id);
  assert(x.series.length>0,id);
  const data = new Map();
  for(const point of x.series) {
    assert(Number.isInteger(point.year) && point.year>=2012 && point.year<=year && !data.has(point.year),id);
    assert.equal(count(point.count),point.count,id);
    data.set(point.year,point.count);
  }
  const years = Array.from({length:5},(_,i)=>year-4+i);
  assert.equal(x.ytdCount,data.get(year)??0,id);
  assert.equal(x.prevYearCount,data.get(year-1)??0,id);
  assert.equal(x.fiveYearCount,years.reduce((v,y)=>v+(data.get(y)??0),0),id);
  if(!deep) return;
  for(const [src,dst,keys] of [['fuelByYear','fuel',FUEL_KEYS],['classByYear','vehicleClass',CLASS_KEYS]]) {
    const table=x[src];
    for(const y of [...years,'active']) {
      const buckets=table[y];
      assert.deepEqual(Object.keys(buckets).sort(),[...keys].sort(),id);
      for(const k of keys) assert.equal(count(buckets[k]),buckets[k],id);
      const delta=Object.values(buckets).reduce((a,b)=>a+b,0)-(y==='active'?x.totalActive:data.get(y)??0);
      if(delta) {
        assert(y==='active' && !x.officeId && Math.abs(delta)<=(id==='India'?5:1),id+' '+src+' '+y+' mismatch '+delta);
        console.warn('Active fleet difference',id,src,delta);
      }
    }
    assert.deepEqual(x[dst].active,table.active,id);
    assert.deepEqual(x[dst].ytd,table[year],id);
    assert.deepEqual(x[dst].prev,table[year-1],id);
    for(const k of keys) assert.equal(x[dst].fiveYear[k],years.reduce((n,y)=>n+table[y][k],0),id);
  }
}

export async function verify(root,previous) {
  const [manifest,national,{states},{rtos,count:size},coverage]=await Promise.all(
    ['manifest','national','states','rtos','coverage'].map(k=>read(root,k)));
  const year=manifest.ytdYear;
  assert.deepEqual(Object.keys(states).sort(),codes);
  assert.deepEqual(manifest.fiveYearRange,[year-4,year]);
  const byId=new Map(rtos.map(r=>[r.officeId,r]));
  assert.equal(size,byId.size);
  assert.equal(size,rtos.length);
  assert.equal(national.totalOffices,size);
  assert.equal(manifest.counts.offices,size);
  const verified=rtos.filter(r=>r.dataStatus==='verified');
  const detail=rtos.filter(r=>r.hasDetailFile);
  assert.equal(manifest.counts.rtosWithStats,verified.length);
  assert.equal(national.officesWithStats,verified.length);
  assert.equal(manifest.counts.rtosWithFullBreakdowns,detail.length);
  assert.equal(coverage.summary.withFullBreakdowns,detail.length);
  for(const [key,status] of Object.entries({zeroActive:'zero',nonRegistering:'non_registering',stateFallbackRejected:'state_fallback_rejected',unavailable:'unavailable'}))
    assert.equal(coverage.summary[key],rtos.filter(r=>r.dataStatus===status).length);
  assert.deepEqual((await fs.readdir(path.join(root,'rtos'))).sort(),detail.map(r=>r.officeId+'.json').sort());
  assert.deepEqual((await fs.readdir(path.join(root,'states'))).sort(),codes.map(c=>c+'.json'));
  checks(national,year,'India',true);
  for(const code of codes) {
    const state=states[code], rows=rtos.filter(r=>r.stateCode===code);
    const {offices,stateCode}=await read(root,'states/'+code);
    const cov=coverage.byState[code];
    assert.equal(stateCode,code);
    assert.equal(state.code,code);
    assert.equal(state.status==='stale',manifest.staleStates.includes(code));
    checks(state,year,code,true);
    assert(rows.length && rows.length===state.officeCount,code);
    assert.equal(cov.totalEntries,rows.length);
    assert.equal(cov.registeringEntries,rows.filter(r=>!['fitness','checkpost'].includes(r.kind)).length);
    assert.equal(cov.fullBreakdowns,rows.filter(r=>r.hasDetailFile).length);
    const ids=rows.filter(r=>r.dataStatus==='verified').map(r=>r.officeId);
    assert.equal(cov.verifiedWithStats,ids.length);
    assert.equal(state.officesWithStats,ids.length);
    assert.deepEqual(Object.keys(offices).sort(),ids.sort());
    for(const r of rows) {
      assert(r.officeId.startsWith(code+'-'));
      if(r.dataStatus!=='verified') {
        assert(!r.hasDetailFile);
        for(const k of metrics) assert.equal(r[k],r.dataStatus==='zero'?0:null,r.officeId);
        continue;
      }
      const id=r.officeId;
      const summary=offices[id];
      assert.equal(summary.officeId,id);
      for(const k of metrics) {
        assert.equal(count(r[k]),r[k],id);
        assert.equal(summary[k],r[k],id+' '+k);
      }
      checks(summary,year,id,false);
      if(r.hasDetailFile) {
        const full=await read(root,'rtos/'+id);
        assert.equal(full.officeId,id);
        assert.equal(full.totalActive,r.totalActive);
        assert.deepEqual(full.series,summary.series);
        checks(full,year,id,true);
      }
    }
  }
  if(previous) for(const old of (await read(previous,'rtos')).rtos) {
    const r=byId.get(old.officeId);
    assert(r,'Lost '+old.officeId);
    if(old.dataStatus==='verified') assert.equal(r.dataStatus,'verified',old.officeId);
    if(old.hasDetailFile) assert(r.hasDetailFile,old.officeId);
  }
  const curated=await fs.readFile(new URL('../../src/data/curatedRtos.ts',import.meta.url),'utf8');
  for(const [,id] of curated.matchAll(/['"]?code['"]?:\s*['"]([A-Z]{2}-\d+)['"]/g)) assert(byId.has(id),'Unmapped '+id);
}
