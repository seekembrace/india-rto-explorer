import { OSM_OFFICES } from '../../data/osmOffices';
import { useState } from 'react';
import { CURATED_RTOS } from '../../data/curatedRtos';
import type { RtoDirectoryEntry, StateRecord } from '../../types';
import { formatDateTimeIST } from '../../utils/format';

interface Props {
  states: Record<string,StateRecord>;
  directory: RtoDirectoryEntry[];
  selected: string | null;
  onSelect: (code:string)=>void;
}
export function CoverageTable({states,directory,selected,onSelect}:Props) {
  const [query,setQuery]=useState('');
  const [metric,setMetric]=useState('details');
  const metrics:Record<string,(office:RtoDirectoryEntry)=>boolean>={
    counts:r=>r.dataStatus==='verified',
    details:r=>r.hasDetailFile,
    addresses:r=>!!CURATED_RTOS[r.officeId]?.address,
    pins:r=>!!OSM_OFFICES[r.officeId],
    contacts:r=>!!CURATED_RTOS[r.officeId]?.contactSource,
  };
  const rows=Object.values(states).map(st=>{
    const offices=directory.filter(r=>r.stateCode===st.code);
    const matches=offices.filter(metrics[metric]).length;
    return {st,matches,total:offices.length};
  }).sort((a,b)=>Number(b.st.code===selected)-Number(a.st.code===selected)||b.matches/b.total-a.matches/a.total||a.st.name.localeCompare(b.st.name));
  const visible=rows.filter(({st})=>(st.code+' '+st.name).toLowerCase().includes(query.trim().toLowerCase()));
  const count=directory.filter(metrics[metric]).length;
  return <section className="panel-section">
    <h2 className="section-title">Coverage by state and UT</h2>
    <select aria-label="Coverage metric" className="search-input" value={metric} onChange={e=>setMetric(e.target.value)} style={{width:'100%',margin:'10px 0'}}>
      <option value="details">Fuel and vehicle class profiles</option>
      <option value="counts">Positive registration counts</option>
      <option value="addresses">Listed addresses</option>
      <option value="pins">Independently sourced OSM candidate pins</option>
      <option value="contacts">Government-sourced contacts</option>
    </select>
    <strong style={{fontSize:21,color:'var(--text)'}}>{count.toLocaleString('en-IN')} / {directory.length.toLocaleString('en-IN')}</strong> across India
    <p style={{margin:'4px 0 10px'}}>Includes every directory entry, even non-registering facilities. A map listing does not establish jurisdiction.</p>
    <input aria-label="Find state in coverage" className="search-input" placeholder="Find a state or UT" value={query} onChange={e=>setQuery(e.target.value)} style={{width:'100%',boxSizing:'border-box'}} />
    <div style={{maxHeight:300,overflowY:'auto',marginTop:8}}>
      {!visible.length && 'No matching state or UT'}
      {visible.map(({st,matches,total})=><button key={st.code} type="button" onClick={()=>onSelect(st.code)}
        style={{display:'block',width:'100%',cursor:'pointer',textAlign:'left',padding:'9px 4px',border:0,background:'transparent',color:'var(--text)',font:'inherit'}}>
        <span style={{display:'flex',justifyContent:'space-between',gap:8}}><strong>{st.name}</strong><span style={{whiteSpace:'nowrap'}}>{matches} / {total}</span></span>
        <span style={{display:'block',height:5,marginTop:4,borderRadius:4,background:'var(--border)'}}><span style={{display:'block',height:'100%',borderRadius:4,background:'var(--accent)',width:100*matches/total+'%'}} /></span>
        <small>{st.status==='stale'?'Retained':'State totals'} · {formatDateTimeIST(st.fetchedAt)}</small>
      </button>)}
    </div>
  </section>;
}
