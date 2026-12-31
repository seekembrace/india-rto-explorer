// Build a version-specific, atomic cache of only the site's static snapshot.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const dir='dist';
const manifest=JSON.parse(await readFile(join(dir,'data/manifest.json'),'utf8'));
if(manifest.dataset&&!/^versions\/[0-9a-f-]{36}$/.test(manifest.dataset))throw Error('Unsafe snapshot path');
const root=manifest.dataset?'data/'+manifest.dataset:'data';
const walk=async path=>{
  const entries=await readdir(join(dir,path),{withFileTypes:true});
  const files=await Promise.all(entries.map(e=>e.isDirectory()?walk(path+'/'+e.name):[path+'/'+e.name]));
  return files.flat();
};
const paths=[...new Set(['index.html','sources.html','manifest.webmanifest','dependency-licenses.txt','data/manifest.json','data/india.topojson',...await walk('icons'),...await walk('assets'),...['national.json','states.json','rtos.json','coverage.json'].map(x=>root+'/'+x),...await walk(root+'/states'),...await walk(root+'/rtos')])].sort();
const hash=createHash('sha256').update(manifest.version+paths.join('|')).update(await readFile(join(dir,'sources.html'))).update(await readFile(new URL(import.meta.url))).digest('hex').slice(0,20);
const worker=`const PREFIX='rto-atlas-offline-';const VERSION=PREFIX+'${hash}';const PATHS=${JSON.stringify(paths)};
const url=p=>new URL(p,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(VERSION);
 try{await cache.addAll(PATHS.map(p=>new Request(url(p),{cache:'reload'})));}
 catch(err){await caches.delete(VERSION);throw err;}
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==VERSION)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url),scope=new URL(self.registration.scope);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const path=u.pathname.slice(scope.pathname.length);
 if(r.mode==='navigate'){
   e.respondWith((async()=>{const c=await caches.open(VERSION);try{const response=await fetch(r);if(response.ok)return response;}catch{}return (await c.match(url(path==='sources.html'?'sources.html':'index.html')))||Response.error();})());return;
 }
 if(!PATHS.includes(path))return;
 e.respondWith((async()=>{const c=await caches.open(VERSION);if(u.searchParams.has('v')){try{const response=await fetch(r);if(response.ok)return response;}catch{}}return (await c.match(url(path)))||fetch(r);})());
});`;
await writeFile(join(dir,'sw.js'),worker);
console.log('Offline snapshot precache:',paths.length,'static files; version',manifest.version);
