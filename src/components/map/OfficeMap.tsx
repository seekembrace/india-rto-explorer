import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { OsmOffice } from '../../data/osmOffices';

export function OfficeMap({ office }: { office: OsmOffice }) {
  const [show, setShow] = useState(false);
  const [tileFailed, setTileFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!show || !container.current) return;
    const [lon,lat] = office.coords;
    // Only independently sourced interior city locations. The national and state map uses SoI data.
    // Keep street imagery local to the selected city; never use raster tiles as a political boundary layer.
    const bounds = L.latLngBounds([lat-.035,lon-.035],[lat+.035,lon+.035]);
    const map = L.map(container.current,{minZoom:15,maxZoom:19, maxBounds:bounds,maxBoundsViscosity:1,scrollWheelZoom:false})
      .setView([lat,lon],16);
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxZoom:19,noWrap:true, bounds,keepBuffer:1,referrerPolicy:'strict-origin-when-cross-origin',
    }).addTo(map);
    tiles.on('tileerror',()=>setTileFailed(true));
    const icon = L.divIcon({className:'atlas-leaflet-icon',html:'<span aria-hidden="true" class="atlas-office-pin"><b>RTO</b></span>',iconSize:[38,38],iconAnchor:[19,38],popupAnchor:[0,-38]});
    const popup = document.createElement('div');
    const name = document.createElement('strong'); name.textContent=office.code+' · '+office.displayName;
    const detail = document.createElement('p');detail.textContent='OpenStreetMap candidate location. Confirm before travelling.';
    const source = document.createElement('a');source.textContent='View mapped feature';source.href=office.source;source.target='_blank';source.rel='noreferrer';
    popup.append(name,detail,source);
    L.marker([lat,lon],{icon,title:office.code+' '+office.displayName,alt:office.code+' '+office.displayName}).bindPopup(popup).addTo(map);
    const ro = new ResizeObserver(()=>map.invalidateSize());ro.observe(container.current);
    return ()=>{ro.disconnect();map.remove();};
  },[show,office]);
  return <div className="office-map-card">
    {!show ? <button type="button" className="text-link" onClick={()=>{setTileFailed(false);setShow(true);}}>Load OpenStreetMap street map</button> :
      <><div ref={container} className="office-leaflet-map" aria-label={'Street map for '+office.code}/>
      {tileFailed && <p role="status">Some street tiles are unavailable. <a href={office.source} target="_blank" rel="noreferrer">Open the mapped feature</a>.</p>}</>}
    <small>Candidate location · <a href={office.source} target="_blank" rel="noreferrer">OpenStreetMap feature</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">ODbL</a></small>
  </div>;
}
