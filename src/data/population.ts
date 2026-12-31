// Census 2011 persons, not projections. Current boundary adjustments are documented in Sources.
export const POPULATION_YEAR = 2011;
export const POPULATION_SOURCE = 'https://cbhidghs.mohfw.gov.in/sites/default/files/NHP/National-health-2021.pdf#page=39';
export const POPULATION_SPLITS = {
  apTs: 'https://cse.ap.gov.in/MISdownload/MIS_REPORT_NOTIFICATION/Educational%20Statistics%202019-20.pdf#page=7',
  jkLa: 'https://www.mha.gov.in/MHA1/Par2017/pdfs/par2018-pdfs/rs-1912018/1021.pdf',
  dd: 'https://www.statetsp.tribal.gov.in/PopulationDetail.aspx',
};
export const POPULATION_2011: Readonly<Record<string,number>> = {
  IN:1210854977, AP:49577103, AR:1383727, AS:31205576, BR:104099452,
  CG:25545198, GA:1458545, GJ:60439692, HR:25351462, HP:6864602,
  JK:12267013, JH:32988134, KA:61095297, KL:33406061, MP:72626809,
  MH:112374333, MN:2855794, ML:2966889, MZ:1097206, NL:1978502,
  OD:41974218, PB:27743338, RJ:68548437, SK:610577, TN:72147030,
  TS:35003674, TR:3673917, UP:199812341, UK:10086292, WB:91276115,
  AN:380581, CH:1055450, DD:586956, DL:16787941, LA:274289, LD:64473, PY:1247953,
};
export function vehiclesPerThousand(count:number|null,code:string):number|null {
  const population=POPULATION_2011[code];
  return count===null || !Number.isFinite(count) || count<0 || !population ? null : count/population*1000;
}
