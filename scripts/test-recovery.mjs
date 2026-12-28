import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {client,current,read,restore,publish,count} from './shared/recovery.mjs';
import {verify} from './shared/integrity.mjs';

const root=await current(path.resolve('public/data'));
const {states}=await read(root,'states');
const temp=await fs.mkdtemp(path.join(os.tmpdir(),'vahan-test-'));
const write=(name,data)=>fs.writeFile(path.join(temp,name+'.json'),JSON.stringify(data));
try {
  for(const invalid of [null,undefined,-1,'','N/A','-100',1.9,NaN,'123garbage']) assert.throws(()=>count(invalid));
  assert.equal(count('1,23,456'),123456);
  const ka=await restore(root,states.KA,states.KA.ytdYear);
  assert.equal(ka.rows.length,states.KA.officeCount);
  assert.equal(Object.keys(ka.offices).length,states.KA.officesWithStats);
  for(const id of ['KA-41','KA-05']) assert.equal(ka.details[id].totalActive,ka.offices[id].totalActive);
  await assert.rejects(restore(root,states.KA,states.KA.ytdYear+1),/reporting year/);

  let now=0;
  const seen=new Set();
  const api=client('https://fixture.invalid/',temp,async url=>{
    if(!seen.has(url)) {
      seen.add(url);
      return new Response(null,{status:429,headers:{'Retry-After':'4'}});
    }
    return Response.json({url});
  },async ms=>{now+=ms;},()=>now);
  for(let i=0;i<150;i++) {
    const before=now;
    assert.equal((await api(String(i))).url,'https://fixture.invalid/'+i);
    assert(now-before>=4000);
  }
  assert.equal(seen.size,150);
  for (const status of [401,403,407,451,429,200]) {
    let attempts=0;
    const blocked=client('https://fixture.invalid/',temp,async ()=>{
      attempts++;
      return new Response('',{status, headers:{'Content-Type':status===200?'text/html':'application/json'}});
    },async ms=>{now+=ms;},()=>now);
    await assert.rejects(blocked('denied'),/stopped/);
    await assert.rejects(blocked('another'),/stopped/);
    assert.equal(attempts,status===429?5:1);
  }
  const resume=client('https://fixture.invalid/',temp,()=>{throw Error('Checkpoint ignored');});
  assert.equal((await resume('0')).url,'https://fixture.invalid/0');

  await write('manifest',{version:'previous'});
  const stage=await fs.mkdtemp(path.join(temp,'stage-'));
  await fs.writeFile(path.join(stage,'manifest.json'),'{"version":"new"}');
  await assert.rejects(publish(temp,stage,()=>{throw Error('Interrupted');}),/Interrupted/);
  assert.equal((await read(temp,'manifest')).version,'previous');
  await publish(temp,stage,async()=>{});
  assert.equal((await read(await current(temp),'manifest')).version,'new');

  for(const name of ['states','rtos','national','manifest','coverage']) await write(name,await read(root,name));
  for(const name of ['states','rtos']) await fs.cp(path.join(root,name),path.join(temp,name),{recursive:true});
  await verify(temp,root);
  // Run the actual sync in a disposable repository. Only Chandigarh responds.
  const sandbox=path.join(temp,'sandbox');
  await fs.mkdir(path.join(sandbox,'src/data'),{recursive:true});
  await fs.cp('scripts',path.join(sandbox,'scripts'),{recursive:true});
  await fs.copyFile('src/data/curatedRtos.ts',path.join(sandbox,'src/data/curatedRtos.ts'));
  const output=path.join(sandbox,'public/data');
  await fs.mkdir(output,{recursive:true});
  for(const name of ['states','rtos','national.json','states.json','rtos.json','coverage.json','manifest.json'])
    await fs.cp(path.join(temp,name),path.join(output,name),{recursive:true});
  await fs.writeFile(path.join(sandbox,'stub.mjs'),`
    import fs from 'node:fs';
    const state=JSON.parse(fs.readFileSync('public/data/states.json')).states.CH;
    const RealDate=Date;
    globalThis.Date=class extends RealDate { constructor(...args){super(...(args.length?args:[state.ytdYear+'-12-28T12:00:00Z']));} };
    globalThis.fetch=async url=>{
      const q=new URL(url).searchParams;
      if(q.get('stateCode')!=='CH') return new Response(null,{status:404});
      if(url.includes('json_rtos')) return Response.json([{rtoCode:1,rtoName:'CHANDIGARH UT (RLA AND STA) - CH1'}]);
      if(url.includes('dashboardcount')) return Response.json({totalTransactions:state.totalActive});
      if(url.includes('durationWise')) return Response.json(state.series.map(p=>({year:p.year,registeredVehicleCount:p.count})));
      const n=q.get('timePeriod')==='2'?state.totalActive:state.series.find(p=>p.year===Number(q.get('toYear'))).count;
      return Response.json({labels:['OTHER'],data:[n]});
    };
  `);
  execFileSync(process.execPath,['--import','./stub.mjs','scripts/sync_vahan.mjs'],{
    cwd:sandbox,env:{...process.env,GITHUB_STEP_SUMMARY:''},timeout:45000,stdio:'pipe'
  });
  const updated=await current(output);
  assert.notEqual(updated,output);
  assert.equal((await read(updated,'manifest')).staleStates.length,35);
  assert.deepEqual((await read(updated,'states/KA')).offices,ka.offices);
  assert.deepEqual(await read(updated,'rtos/KA-41'),ka.details['KA-41']);
  await verify(updated,root);
  execFileSync(process.execPath,['--import','./stub.mjs','scripts/sync_vahan.mjs','--daily'],{
    cwd:sandbox,env:{...process.env,GITHUB_STEP_SUMMARY:''},timeout:45000,stdio:'pipe'
  });
  const daily=await current(output);
  assert.notEqual(daily,updated);
  await verify(daily,updated);
  assert.deepEqual(await read(daily,'rtos/KA-41'),ka.details['KA-41']);
  assert.equal((await read(daily,'manifest')).timestamps.directory,(await read(updated,'manifest')).timestamps.directory);
  const id='rtos/KA-41';
  const good=await read(root,id);
  for(const mutate of [
    x=>x.fuelByYear[x.ytdYear].electric++,
    x=>x.classByYear.active.twoWheeler++,
    x=>x.series.push(x.series[0]),
    x=>x.series[0].count=-1,
    x=>x.vehicleClass.fiveYear.other++
  ]) {
    const bad=structuredClone(good);
    mutate(bad);
    await write(id,bad);
    await assert.rejects(verify(temp,root));
  }
  await write(id,good);
  const summary=await read(root,'states/KA');
  delete summary.offices['KA-41'];
  await write('states/KA',summary);
  await assert.rejects(verify(temp,root));
  await write('states/KA',await read(root,'states/KA'));
  delete states.KA;
  await write('states',{states});
  await assert.rejects(verify(temp,root));
  console.log('Recovery, 150 throttled requests, rollover, publication and corruption checks passed');
} finally { await fs.rm(temp,{recursive:true,force:true}); }
