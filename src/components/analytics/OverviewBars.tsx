import type { ClassBuckets, FuelBuckets } from '../../types';
import { sharesTo100 } from '../../utils/overview';
import { formatExactIN } from '../../utils/format';

type Item={label:string;count:number;color:string};
function Bars({items,totalCount,fuel}:{items:Item[]|null;totalCount:number|null;fuel:boolean}) {
  const rounded=items && sharesTo100(items.map(x=>x.count));
  const total=items?.reduce((a,b)=>a+b.count,0)??0;
  const shares=rounded && items && (fuel?items.map(x=>x.count/total*100):rounded);
  if(!items||!shares) return <p className="story-muted">Data unavailable</p>;
  return <div className="story-bars">
    {items.map((item,i)=><div className="story-bar-row" key={item.label}>
      <div className="story-bar-label">
        <span>{fuel&&<span className="legend-dot" style={{background:item.color}}/>}{item.label}</span>
        <span className="story-bar-value tabular"><strong>{shares[i].toFixed(1)}%</strong><span>{formatExactIN(item.count)}</span></span>
      </div>
      <div className="story-track" role="img" aria-label={`${item.label}: ${shares[i].toFixed(1)}%`}><span style={{width:`${item.count/total*100}%`,background:item.color}}/></div>
    </div>)}
    {totalCount!==null&&total!==totalCount&&<p className="story-muted">Shares use the available breakdown counts, which differ from the headline total.</p>}
  </div>;
}
export function OverviewClassBars({data,count}:{data:ClassBuckets|null;count:number|null}) {
  return <Bars totalCount={count} fuel={false} items={data?[
    {label:'Two-wheelers',count:data.twoWheeler,color:'#0f766e'},
    {label:'Cars / LMV',count:data.lmvCar,color:'#0284c7'},
    {label:'Three-wheelers / e-rickshaws',count:data.threeWheeler,color:'#d97706'},
    {label:'Commercial / heavy',count:data.commercialHeavy,color:'#475569'},
    {label:'Tractor / agriculture',count:data.tractorAgri,color:'#65a30d'},
    {label:'Other',count:data.other,color:'#94a3b8'}
  ]:null}/>;
}
export function OverviewFuelBars({data,count}:{data:FuelBuckets|null;count:number|null}) {
  return <Bars totalCount={count} fuel items={data?[
    {label:'Petrol / ethanol',count:data.petrol,color:'var(--fuel-petrol)'},
    {label:'Diesel',count:data.diesel,color:'var(--fuel-diesel)'},
    {label:'Electric (EV)',count:data.electric,color:'var(--fuel-electric)'},
    {label:'CNG / LPG',count:data.cngLpg,color:'var(--fuel-cng)'},
    {label:'Hybrid',count:data.hybrid,color:'var(--fuel-hybrid)'},
    {label:'Other',count:data.other,color:'var(--fuel-other)'}
  ]:null}/>;
}
