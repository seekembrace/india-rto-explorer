import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash, randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';

export function count(raw) {
  if (typeof raw === 'string' && /^(?:\d+|\d{1,3}(?:,\d{2,3})*,\d{3})$/.test(raw.trim())) raw = Number(raw.replaceAll(',', ''));
  if (!Number.isSafeInteger(raw) || raw < 0) throw Error('Invalid count: '+raw);
  return raw;
}

export function client(origin, checkpoint, request = fetch, wait = sleep, clock = Date.now) {
  let limit = Math.max(1, Math.min(6, Number.parseInt(process.env.VAHAN_CONCURRENCY,10) || 3));
  let pausedUntil = 0, active = 0;
  let halted = null;
  const queue = [];
  function drain() {
    while(active < limit && queue.length) { active++; queue.shift()(); }
  }
  return async (url) => {
    const file = path.join(checkpoint,createHash('sha256').update(url).digest('hex'));
    try { return JSON.parse(await fs.readFile(file,'utf8')); } catch { /* new or interrupted request */ }
    await new Promise(resolve => {queue.push(resolve); drain();});
    try {
      for (let attempt=0; ; attempt++) {
        if (halted) throw halted;
        while(clock() < pausedUntil) await wait(Math.ceil(pausedUntil-clock()));
        if (halted) throw halted;
        let retry = true;
        try {
          const response = await request(origin+url, {signal:AbortSignal.timeout(20000), headers:{Accept:'application/json'}});
          if (!response.ok) {
            retry = response.status === 429 || response.status >= 500;
            if (response.status === 429 || response.status === 503) {
              limit = Math.max(1, Math.floor(limit/2));
              const h = response.headers.get('Retry-After');
              const delay = h && /^\d+$/.test(h) ? +h*1000 : (Date.parse(h || '')-clock() || 0);
              pausedUntil = Math.max(pausedUntil,clock()+Math.max(delay,2000*2**attempt)+Math.random()*500);
            }
            if ([401, 403, 407, 451].includes(response.status) || (response.status === 429 && attempt >= 4)) {
              halted = Error('HTTP '+response.status+' • further upstream requests stopped for this run');
              retry = false;
              throw halted;
            }
            throw Error('HTTP '+response.status);
          }
          if (response.headers.get('content-type')?.toLowerCase().includes('text/html')) {
            halted = Error('Unexpected HTML response • upstream requests stopped for this run');
            retry = false;
            throw halted;
          }
          const value = await response.json();
          if (!value || value.error) throw Error('Invalid upstream JSON');
          await fs.writeFile(file,JSON.stringify(value));
          return value;
        } catch(err) {
          if (!retry || attempt >= 4) throw err;
          await wait(500*2**attempt + Math.random()*500);
        }
      }
    } finally { active--; drain(); }
  };
}

export async function read(root,name) {
  return JSON.parse(await fs.readFile(path.join(root,name+'.json'),'utf8'));
}
export async function current(root) {
  const {dataset} = await read(root,'manifest');
  if (!dataset) return root;
  if (!/^versions\/[0-9a-f-]{36}$/.test(dataset)) throw Error('Invalid dataset');
  return path.join(root,dataset);
}

export async function publish(root, stage, validate) {
  await validate(stage);
  const previous = await current(root);
  const id = randomUUID();
  const dataset = 'versions/'+id;
  const pointer = path.join(root,'.manifest-'+id);
  const manifest = await read(stage,'manifest');
  await fs.mkdir(path.join(root,'versions'),{recursive:true});
  await fs.rename(stage,path.join(root,dataset));
  await fs.writeFile(pointer, JSON.stringify({...manifest,dataset},null,2));
  await fs.rename(pointer,path.join(root,'manifest.json'));
  // Only expire generated snapshots that have had a full week to drain old tabs.
  const versions=path.join(root,'versions');
  for (const dir of await fs.readdir(versions,{withFileTypes:true})) {
    if(!dir.isDirectory() || !/^[0-9a-f-]{36}$/.test(dir.name) || dir.name===id) continue;
    const candidate=path.join(versions,dir.name);
    if(candidate===previous) continue;
    try {
      const archived=await read(candidate,'manifest');
      if(archived.source==='parivahan-snapshot' && Date.parse(archived.version)<Date.now()-7*86400000)
        await fs.rm(candidate,{recursive:true});
    } catch(err) { console.warn('Kept older snapshot',err.message); }
  }
}

export async function restore(root, state, year) {
  const code = state.code;
  if (state.ytdYear !== year) throw Error('Cannot reuse a previous reporting year: '+code);
  const rows = (await read(root,'rtos')).rtos.filter(r=>r.stateCode===code);
  const {offices} = await read(root,'states/'+code);
  if (!rows.length || rows.length !== state.officeCount) throw Error('Incomplete fallback '+code);
  const details = {};
  for (const r of rows) {
    if (r.dataStatus === 'verified' && !offices[r.officeId]) throw Error('Missing '+r.officeId);
    if (r.hasDetailFile) details[r.officeId] = await read(root,'rtos/'+r.officeId);
  }
  return {rows,offices,details};
}
