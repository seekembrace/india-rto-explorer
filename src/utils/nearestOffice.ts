import { CURATED_RTOS } from '../data/curatedRtos';
import type { RtoDirectoryEntry } from '../types';

export function nearestMappedOffice(latitude:number,longitude:number,directory:RtoDirectoryEntry[]) {
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180) return null;
  const rad=Math.PI/180;
  let result:{office:RtoDirectoryEntry;km:number;approximate:boolean}|null=null;
  for(const office of directory) {
    const meta=CURATED_RTOS[office.officeId];
    if(!meta?.coords || office.kind==='fitness'||office.kind==='checkpost'||office.dataStatus==='non_registering') continue;
    const [lon,lat]=meta.coords;
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180) continue;
    const a=Math.sin((lat-latitude)*rad/2)**2+Math.cos(latitude*rad)*Math.cos(lat*rad)*Math.sin((lon-longitude)*rad/2)**2;
    const km=6371*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,a))));
    if(!result||km<result.km) result={office,km,approximate:meta.coordStatus==='approximate'};
  }
  return result;
}
