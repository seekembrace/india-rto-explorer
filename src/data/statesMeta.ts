export interface StateMeta {
  code: string;
  name: string;
  /** Matches st_nm in public/data/india.topojson */
  topoName: string;
  aliases: string[];
  capital: string;
  center: [number, number]; // [lon, lat]
  portalUrl: string;
  isUT?: boolean;
}

export const STATES_META: StateMeta[] = [
  { code: 'AN', name: 'Andaman and Nicobar Islands', topoName: 'Andaman and Nicobar Islands', aliases: ['AN'], capital: 'Sri Vijaya Puram', center: [92.73, 11.62], portalUrl: 'https://transport.andaman.gov.in/', isUT: true },
  { code: 'AP', name: 'Andhra Pradesh', topoName: 'Andhra Pradesh', aliases: ['AP'], capital: 'Amaravati', center: [80.65, 16.51], portalUrl: 'https://www.aptransport.org/' },
  { code: 'AR', name: 'Arunachal Pradesh', topoName: 'Arunachal Pradesh', aliases: ['AR'], capital: 'Itanagar', center: [93.61, 27.08], portalUrl: 'https://transport.arunachal.gov.in/' },
  { code: 'AS', name: 'Assam', topoName: 'Assam', aliases: ['AS'], capital: 'Dispur', center: [91.79, 26.14], portalUrl: 'https://transport.assam.gov.in/' },
  { code: 'BR', name: 'Bihar', topoName: 'Bihar', aliases: ['BR'], capital: 'Patna', center: [85.14, 25.59], portalUrl: 'https://state.bihar.gov.in/transport/' },
  { code: 'CG', name: 'Chhattisgarh', topoName: 'Chhattisgarh', aliases: ['CG'], capital: 'Raipur', center: [81.63, 21.25], portalUrl: 'https://cgtransport.gov.in/' },
  { code: 'CH', name: 'Chandigarh', topoName: 'Chandigarh', aliases: ['CH'], capital: 'Chandigarh', center: [76.78, 30.73], portalUrl: 'https://chdtransport.gov.in/', isUT: true },
  { code: 'DD', name: 'Dadra & Nagar Haveli and Daman & Diu', topoName: 'Dadra and Nagar Haveli and Daman and Diu', aliases: ['DD', 'DN'], capital: 'Daman', center: [72.83, 20.4], portalUrl: 'https://daman.nic.in/', isUT: true },
  { code: 'DL', name: 'Delhi', topoName: 'Delhi', aliases: ['DL'], capital: 'New Delhi', center: [77.21, 28.61], portalUrl: 'https://transport.delhi.gov.in/', isUT: true },
  { code: 'GA', name: 'Goa', topoName: 'Goa', aliases: ['GA'], capital: 'Panaji', center: [73.83, 15.5], portalUrl: 'https://goaonline.gov.in/' },
  { code: 'GJ', name: 'Gujarat', topoName: 'Gujarat', aliases: ['GJ'], capital: 'Gandhinagar', center: [72.64, 23.22], portalUrl: 'https://cot.gujarat.gov.in/' },
  { code: 'HP', name: 'Himachal Pradesh', topoName: 'Himachal Pradesh', aliases: ['HP'], capital: 'Shimla', center: [77.17, 31.1], portalUrl: 'https://himachal.nic.in/transport/' },
  { code: 'HR', name: 'Haryana', topoName: 'Haryana', aliases: ['HR'], capital: 'Chandigarh', center: [76.78, 30.73], portalUrl: 'https://haryanatransport.gov.in/' },
  { code: 'JH', name: 'Jharkhand', topoName: 'Jharkhand', aliases: ['JH'], capital: 'Ranchi', center: [85.31, 23.34], portalUrl: 'https://jhtransport.gov.in/' },
  { code: 'JK', name: 'Jammu and Kashmir', topoName: 'Jammu and Kashmir', aliases: ['JK'], capital: 'Srinagar', center: [74.8, 34.08], portalUrl: 'https://jaktrans.nic.in/', isUT: true },
  { code: 'KA', name: 'Karnataka', topoName: 'Karnataka', aliases: ['KA'], capital: 'Bengaluru', center: [77.59, 12.97], portalUrl: 'https://transport.karnataka.gov.in/' },
  { code: 'KL', name: 'Kerala', topoName: 'Kerala', aliases: ['KL'], capital: 'Thiruvananthapuram', center: [76.94, 8.52], portalUrl: 'https://mvd.kerala.gov.in/' },
  { code: 'LA', name: 'Ladakh', topoName: 'Ladakh', aliases: ['LA'], capital: 'Leh', center: [77.58, 34.15], portalUrl: 'https://ladakh.nic.in/', isUT: true },
  { code: 'LD', name: 'Lakshadweep', topoName: 'Lakshadweep', aliases: ['LD'], capital: 'Kavaratti', center: [72.64, 10.57], portalUrl: 'https://lakshadweep.gov.in/', isUT: true },
  { code: 'MH', name: 'Maharashtra', topoName: 'Maharashtra', aliases: ['MH'], capital: 'Mumbai', center: [72.88, 19.08], portalUrl: 'https://transport.maharashtra.gov.in/' },
  { code: 'ML', name: 'Meghalaya', topoName: 'Meghalaya', aliases: ['ML'], capital: 'Shillong', center: [91.89, 25.58], portalUrl: 'https://megtransport.gov.in/' },
  { code: 'MN', name: 'Manipur', topoName: 'Manipur', aliases: ['MN'], capital: 'Imphal', center: [93.94, 24.82], portalUrl: 'https://manipurtransport.nic.in/' },
  { code: 'MP', name: 'Madhya Pradesh', topoName: 'Madhya Pradesh', aliases: ['MP'], capital: 'Bhopal', center: [77.41, 23.26], portalUrl: 'https://transport.mp.gov.in/' },
  { code: 'MZ', name: 'Mizoram', topoName: 'Mizoram', aliases: ['MZ'], capital: 'Aizawl', center: [92.72, 23.73], portalUrl: 'https://transport.mizoram.gov.in/' },
  { code: 'NL', name: 'Nagaland', topoName: 'Nagaland', aliases: ['NL'], capital: 'Kohima', center: [94.11, 25.67], portalUrl: 'https://transport.nagaland.gov.in/' },
  { code: 'OD', name: 'Odisha', topoName: 'Odisha', aliases: ['OD', 'OR'], capital: 'Bhubaneswar', center: [85.82, 20.3], portalUrl: 'https://odishatransport.gov.in/' },
  { code: 'PB', name: 'Punjab', topoName: 'Punjab', aliases: ['PB'], capital: 'Chandigarh', center: [76.78, 30.73], portalUrl: 'https://punjabtransport.org/' },
  { code: 'PY', name: 'Puducherry', topoName: 'Puducherry', aliases: ['PY'], capital: 'Puducherry', center: [79.81, 11.94], portalUrl: 'https://transport.py.gov.in/', isUT: true },
  { code: 'RJ', name: 'Rajasthan', topoName: 'Rajasthan', aliases: ['RJ'], capital: 'Jaipur', center: [75.79, 26.91], portalUrl: 'https://transport.rajasthan.gov.in/' },
  { code: 'SK', name: 'Sikkim', topoName: 'Sikkim', aliases: ['SK'], capital: 'Gangtok', center: [88.61, 27.33], portalUrl: 'https://sntd.in/' },
  { code: 'TN', name: 'Tamil Nadu', topoName: 'Tamil Nadu', aliases: ['TN'], capital: 'Chennai', center: [80.27, 13.08], portalUrl: 'https://tnsta.gov.in/' },
  { code: 'TR', name: 'Tripura', topoName: 'Tripura', aliases: ['TR'], capital: 'Agartala', center: [91.29, 23.83], portalUrl: 'https://transport.tripura.gov.in/' },
  { code: 'TS', name: 'Telangana', topoName: 'Telangana', aliases: ['TS', 'TG'], capital: 'Hyderabad', center: [78.49, 17.39], portalUrl: 'https://transport.telangana.gov.in/' },
  { code: 'UK', name: 'Uttarakhand', topoName: 'Uttarakhand', aliases: ['UK', 'UA'], capital: 'Dehradun', center: [78.03, 30.32], portalUrl: 'https://transport.uk.gov.in/' },
  { code: 'UP', name: 'Uttar Pradesh', topoName: 'Uttar Pradesh', aliases: ['UP'], capital: 'Lucknow', center: [80.95, 26.85], portalUrl: 'https://uptransport.upsdc.gov.in/' },
  { code: 'WB', name: 'West Bengal', topoName: 'West Bengal', aliases: ['WB'], capital: 'Kolkata', center: [88.36, 22.57], portalUrl: 'https://transport.wb.gov.in/' },
];

export const STATE_BY_CODE = new Map(STATES_META.map((s) => [s.code, s]));

export const STATE_BY_TOPO_NAME = new Map(
  STATES_META.map((s) => [s.topoName.toLowerCase(), s]),
);

export const ALIAS_TO_STATE_CODE: Record<string, string> = {};
for (const st of STATES_META) {
  for (const a of st.aliases) {
    ALIAS_TO_STATE_CODE[a] = st.code;
  }
}

export const SMALL_UTS = ['DL', 'CH', 'PY', 'LD', 'DD', 'GA', 'AN'];

export const OFFICIAL_SERVICES = [
  {
    id: 'rc-status',
    label: 'RC Status',
    desc: 'Check vehicle registration details',
    url: 'https://vahan.parivahan.gov.in/nrservices/faces/user/citizen/citizenlogin.xhtml',
  },
  {
    id: 'echallan',
    label: 'e-Challan',
    desc: 'View & pay pending traffic challans',
    url: 'https://echallan.parivahan.gov.in/index/accused-challan',
  },
  {
    id: 'fancy',
    label: 'Fancy Number',
    desc: 'Bid for VIP / choice registration numbers',
    url: 'https://fancy.parivahan.gov.in/fancy/faces/public/login.xhtml',
  },
  {
    id: 'sarathi',
    label: 'Sarathi DL',
    desc: 'Driving licence & learner services',
    url: 'https://sarathi.parivahan.gov.in/sarathiservice/stateSelection.do',
  },
  {
    id: 'analytics',
    label: 'Parivahan Analytics',
    desc: 'Official MoRTH Vahan public dashboard',
    url: 'https://analytics.parivahan.gov.in/analytics/publicdashboard/vahan',
  },
];
