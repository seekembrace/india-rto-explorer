import { formatDateTimeIST, formatExactIN } from './format';

export interface CardData {
  code:string; title:string; period:string; countLabel:string; count:number|null; evShare:number|null; twoWShare:number|null; snapshot:string;
}

export async function shareImageCard(data:CardData) {
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1080;
  const ctx=canvas.getContext('2d');
  if(!ctx) throw Error('Image creation unavailable');
  const text=(value:string,x:number,y:number,size:number,color='#172a2c',weight=500)=> {
    ctx.fillStyle=color;ctx.font=`${weight} ${size}px system-ui, sans-serif`;ctx.fillText(value,x,y);
  };
  const wrap=(value:string,x:number,y:number,size:number,width:number,color:string,weight=500)=>{
    ctx.font=`${weight} ${size}px system-ui, sans-serif`;
    const words=value.split(' ');let line='';let lineY=y;
    for(const word of words){const candidate=line?line+' '+word:word;if(line&&ctx.measureText(candidate).width>width){text(line,x,lineY,size,color,weight);lineY+=size*1.2;line=word;}else line=candidate;}
    if(line)text(line,x,lineY,size,color,weight);return lineY;
  };
  ctx.fillStyle='#f1f5f3';ctx.fillRect(0,0,1080,1080);
  ctx.fillStyle='#124c48';ctx.fillRect(0,0,1080,190);
  ctx.fillStyle='#fff';ctx.fillRect(54,47,355,94);ctx.fillStyle='#1d4ed8';ctx.fillRect(54,47,55,94);
  text('IND',64,102,18,'#fff',800);text('RTO ATLAS',128,105,38,'#142b31',900);
  text(data.code,770,115,42,'#fff',800);
  const bottom=wrap(data.title,60,270,52,960,'#142b31',800);
  const y=Math.max(bottom+70,375);
  text(data.period,60,y,31,'#43555c',700);
  text(data.count===null?'Data unavailable':formatExactIN(data.count),60,y+85,66,'#124c48',900);
  text(data.countLabel,60,y+125,25,'#43555c');
  ctx.fillStyle='#dce8e4';ctx.fillRect(60,y+165,960,150);
  text('Electric share',86,y+211,26,'#43555c');text(data.evShare===null?'Data unavailable':data.evShare.toFixed(1)+'%',86,y+272,38,'#059669',800);
  text('Two-wheeler share',565,y+211,26,'#43555c');text(data.twoWShare===null?'Data unavailable':data.twoWShare.toFixed(1)+'%',565,y+272,38,'#124c48',800);
  wrap('Source: MoRTH Parivahan Analytics (VAHAN)',60,920,29,960,'#43555c',700);
  wrap('Snapshot: '+(data.snapshot?formatDateTimeIST(data.snapshot):'Data unavailable'),60,960,25,960,'#43555c');
  text('Independent project · seekembrace.github.io/india-rto-explorer',60,1016,24,'#43555c');
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('Could not generate image');
  const file=new File([blob],`rto-atlas-${data.code.toLowerCase()}.png`,{type:'image/png'});
  if(navigator.canShare?.({files:[file]})&&navigator.share){
    try{await navigator.share({files:[file],title:data.title});return;}catch(err){if(err instanceof DOMException&&err.name==='AbortError')return;}
  }
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=file.name;document.body.appendChild(a);a.click();a.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),5000);
}
