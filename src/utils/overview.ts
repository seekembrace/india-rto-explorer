import type { Timeframe, YearPoint } from '../types';
import { formatExactIN } from './format';

/** Rounded tenths of one percent, apportioned from exact recorded counts. */
export function sharesTo100(values: number[]): number[] | null {
  if (values.some(v => !Number.isFinite(v) || v < 0)) return null;
  const total=values.reduce((a,b)=>a+b,0);
  if (total<=0) return null;
  const raw=values.map(v=>v/total*1000);
  const steps=raw.map(Math.floor);
  const order=raw.map((v,i)=>({i,remainder:v-steps[i]})).sort((a,b)=>b.remainder-a.remainder || a.i-b.i);
  const missing=1000-steps.reduce((a,b)=>a+b,0);
  for(let i=0;i<missing;i++) steps[order[i].i]++;
  return steps.map(v=>v/10);
}

export function headlineCount(count:number):string {
  const rounded=(n:number)=>n.toLocaleString('en-IN',{maximumFractionDigits:2});
  return count>=1e7 ? rounded(count/1e7)+' crore' : count>=1e5 ? rounded(count/1e5)+' lakh' : formatExactIN(count);
}

export function snapshotDay(iso:string): string {
  const date=new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'}).format(date);
}

/** Never compare an incomplete year, multi-year period or fleet against annual registrations. */
export function completedYearChange(series:YearPoint[] | undefined, tf:Timeframe, ytdYear:number): {year:number;previous:number;change:number}|null {
  const year=tf==='prev'?ytdYear-1:tf.startsWith('year:')?Number(tf.slice(5)):null;
  if(year===null||year>=ytdYear) return null;
  const a=series?.find(p=>p.year===year)?.count;
  const b=series?.find(p=>p.year===year-1)?.count;
  if(a===undefined||b===undefined||!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=0) return null;
  return {year,previous:year-1,change:(a-b)/b*100};
}
