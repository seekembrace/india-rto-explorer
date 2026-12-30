/** Independently located OSM features, 30 Dec 2026. Candidate locations, not official surveyed coordinates.
 * Coordinates and OSM feature references are OpenStreetMap contributor data, ODbL 1.0.
 * Do not append Google-derived coordinates to this table.
 */
export interface OsmOffice {
  code: string;
  displayName: string;
  coords: [number, number]; // [longitude, latitude]
  source: string;
}
export const OSM_OFFICES: Record<string, OsmOffice> = {
  'KA-01': { code:'KA-01', displayName:'HSR Layout RTO', coords:[77.6465671,12.9219084], source:'https://www.openstreetmap.org/way/1125988175' },
  'KA-04': { code:'KA-04', displayName:'Yeshwantpura RTO', coords:[77.5564016,13.0200497], source:'https://www.openstreetmap.org/way/1087820288' },
  'KA-09': { code:'KA-09', displayName:'Regional Transport Office, Chamarajapuram', coords:[76.6421783,12.2987037], source:'https://www.openstreetmap.org/way/312533339' },
  'KA-51': { code:'KA-51', displayName:'Electronics City RTO', coords:[77.6112689,12.8871751], source:'https://www.openstreetmap.org/way/259160040' },
  'KA-53': { code:'KA-53', displayName:'K R Puram RTO Office', coords:[77.7164171,13.0236022], source:'https://www.openstreetmap.org/way/239759324' },
  'MH-12': { code:'MH-12', displayName:'RTO Pune', coords:[73.8632719,18.5299478], source:'https://www.openstreetmap.org/node/13644196892' },
};
