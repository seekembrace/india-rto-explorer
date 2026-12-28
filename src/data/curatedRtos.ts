export interface CuratedRtoMeta {
  /** Verified VAHAN administrative office ID matching public/data/rtos.json */
  code: string;
  /** Additional vehicle registration prefixes served by this office */
  aliases?: string[];
  displayName: string;
  locality: string;
  address: string;
  timings?: string;
  placeId?: string;
  contactSource?: string;
  workingDays?: string;
  phone?: string;
  email?: string;
  pincodes: string[];
  coords?: [number, number]; // [lon, lat]
  coordStatus: 'verified' | 'approximate';
  mapsQuery: string;
  sourceNote: string;
  lastVerified: string;
}

/**
 * Manually curated real-world RTO office metadata (zero-cost keyless Google Maps embeds).
 * Resolved inconsistencies (Dec 2026 audit):
 *   - AP-16 (Vijayawada RTA) replaces AP-39 (AP-39 is a statewide registration series)
 */
export const CURATED_RTOS: Record<string, CuratedRtoMeta> = {
  'AR-01': {
    "code": "AR-01",
    "displayName": "Itanagar Capital Region",
    "locality": "Itanagar",
    "address": "Inter state truck terminal office, Lekhi, Arunachal Pradesh 791110",
    "placeId": "ChIJ0xKN8fEBRDcRuScwjAV7iQI",
    "pincodes": [
      "791110"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "DTO office Lekhi, Inter state truck terminal office, Lekhi, Arunachal Pradesh 791110",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'DD-01': {
    "code": "DD-01",
    "displayName": "Silvassa",
    "locality": "Silvassa",
    "address": "Dadra and Nagar Haveli and Daman and Diu 396235",
    "placeId": "ChIJt36olL_M4DsRwo9H7PkKdp0",
    "pincodes": [
      "396235"
    ],
    "coords": [
      72.97069,
      20.26706
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Silvassa RTO OFFICE, 7X8C+R79, Dadra and Nagar Haveli and Daman and Diu 396235, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'HP-63': {
    "code": "HP-63",
    "displayName": "RTO Shimla",
    "locality": "Shimla",
    "address": "Hari Mandir, RTO Office Shimla, Cart Rd, Chaura Maidan, Shimla, Himachal Pradesh 171004",
    "placeId": "ChIJZUm-9eF4BTkReEqlL2gJ0O8",
    "pincodes": [
      "171004"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Regional Transport Office, Hari Mandir, RTO Office Shimla, Cart Rd, Chaura Maidan, Shimla, Himachal Pradesh 171004, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'LD-01': {
    "code": "LD-01",
    "displayName": "Kavaratti",
    "locality": "Kavaratti",
    "address": "Kavaratti, Lakshadweep 682555",
    "placeId": "ChIJN5uyRwZLnjsRG0hTSOgXdq4",
    "pincodes": [
      "682555"
    ],
    "coords": [
      72.64081,
      10.56506
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Road Transport Office, HJ8R+28H, Kavaratti, Lakshadweep 682555, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'ML-05': {
    "code": "ML-05",
    "displayName": "Shillong",
    "locality": "Shillong",
    "address": "Lachumiere, Shillong, Meghalaya 793001",
    "placeId": "ChIJx_lirZB-UDcRbLfQP77sJs8",
    "contactSource": "https://megtransport.gov.in/gro.html",
    "email": "dto.shillong@gmail.com",
    "pincodes": [
      "793001"
    ],
    "coords": [
      91.88544,
      25.56856
    ],
    "coordStatus": "approximate",
    "mapsQuery": "District Transport Office, HV9P+C5R, Lachumiere, Shillong, Meghalaya 793001, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'MN-01': {
    "code": "MN-01",
    "displayName": "Imphal West",
    "locality": "Imphal",
    "address": "Babupara, Imphal, Manipur 795001",
    "placeId": "ChIJ-7Mu-1MmSTcRhNDBwG76k68",
    "pincodes": [
      "795001"
    ],
    "coords": [
      93.94131,
      24.79956
    ],
    "coordStatus": "approximate",
    "mapsQuery": "DTO,IMPHAL WEST, QWXR+RGG, Babupara, Imphal, Manipur 795001, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'MZ-01': {
    "code": "MZ-01",
    "displayName": "Aizawl DTO",
    "locality": "Aizawl",
    "address": "Chaltlang-Bawngkawn Rd, Chaltlang, Aizawl, Mizoram 796012",
    "placeId": "ChIJMXTKnzDrTTcRHSCjQj47hp4",
    "contactSource": "https://transport.mizoram.gov.in/uploads/attachments/2022/05/b6e09a79a8f3b731eb4ecf7c4da7c248/citizens-charter-transport-department-2022.pdf#page=9",
    "phone": "0389-2318239",
    "pincodes": [
      "796012"
    ],
    "coords": [
      92.72456,
      23.75131
    ],
    "coordStatus": "approximate",
    "mapsQuery": "DTO, Aizawl, QP2F+GR6, Chaltlang-Bawngkawn Rd, Chaltlang, Aizawl, Mizoram 796012, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'NL-01': {
    "code": "NL-01",
    "displayName": "Kohima RTO",
    "locality": "Kohima",
    "address": "Kohima, Nagaland 797004",
    "placeId": "ChIJD75qxaYhRjcRvadEWMseczM",
    "pincodes": [
      "797004"
    ],
    "coords": [
      94.10556,
      25.71206
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Regional Transport Office, P464+R6W, Kohima, Nagaland 797004, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'PB-02': {
    "code": "PB-02",
    "displayName": "RTO Amritsar",
    "locality": "Amritsar",
    "address": "Goal Bagh, Amritsar, Punjab 143001",
    "placeId": "ChIJbV9XPgllGTkR6H4c70TYvgU",
    "contactSource": "https://punjab.gov.in/government/departments/department-of-transport/",
    "phone": "0183-2565244",
    "pincodes": [
      "143001"
    ],
    "coords": [
      74.86419,
      31.62919
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Road Transport Office, Amritsar (RTO Amritsar), JVH7+MMM, Goal Bagh, Amritsar, Punjab 143001, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'TR-01': {
    "code": "TR-01",
    "displayName": "West Tripura Jtc",
    "locality": "Agartala",
    "address": "Transport Bhawan, Banamalipur, Abhay Nagar, Agartala, Tripura 799001",
    "placeId": "ChIJVavf8QX0UzcRQrzYGPDFhvs",
    "pincodes": [
      "799001"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Office Of The Joint Transport Commissioner Parivahan Bhawan, Transport Bhawan, Banamalipur, Abhay Nagar, Agartala, Tripura 799001, India",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },

  'KA-01': {
    "code": "KA-01",
    "displayName": "Bengaluru Central (HSR Layout / Koramangala) RTO",
    "locality": "HSR Layout, Bengaluru",
    "address": "21st Main Rd, Agara Village, 1st Sector, HSR Layout, Bengaluru, Karnataka 560102",
    "placeId": "ChIJq3o5mN4VrjsRYoE28HsMPmg",
    "pincodes": [
      "560001",
      "560025",
      "560034",
      "560068",
      "560095",
      "560102"
    ],
    "coords": [
      77.64669,
      12.92169
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bengaluru Central RTO, 21st Main Rd, Agara Village, 1st Sector, HSR Layout, Bengaluru, Karnataka 560102",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-02': {
    "code": "KA-02",
    "displayName": "Bengaluru West (Rajajinagar) RTO",
    "locality": "Rajajinagar, Bengaluru",
    "address": "BBMP Complex, 12th Main Rd, 2nd Block, Rajajinagar, Bengaluru, Karnataka 560010",
    "placeId": "ChIJcfwwIYw9rjsRBQeNGizTSm8",
    "pincodes": [
      "560010",
      "560021",
      "560040",
      "560079",
      "560086"
    ],
    "coords": [
      77.5542,
      12.9982
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bengaluru West RTO, BBMP Complex, 12th Main Rd, 2nd Block, Rajajinagar, Bengaluru, Karnataka 560010",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-03': {
    "code": "KA-03",
    "displayName": "Bengaluru East (Indiranagar / Kasturinagar) RTO",
    "locality": "Kasturinagar / Indiranagar, Bengaluru",
    "address": "Jyothi Nagar, 3CM-311, Jyothi Nagar, Kasturi Nagar, Bengaluru, Karnataka 560016",
    "placeId": "ChIJ_fMlSwARrjsR3Hf8JaU4sWQ",
    "pincodes": [
      "560008",
      "560016",
      "560038",
      "560043",
      "560075",
      "560093"
    ],
    "coords": [
      77.6612,
      13.0052
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bengaluru East RTO, Jyothi Nagar, 3CM-311, Jyothi Nagar, Kasturi Nagar, Bengaluru, Karnataka 560016",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-04': {
    "code": "KA-04",
    "displayName": "Bengaluru North (Yeshwanthpur) RTO",
    "locality": "Yeshwanthpur, Bengaluru",
    "address": "3rd Floor, Shopping Complex, Railway Station Rd, Kamla Nehru. Extension, Yeswanthpur, Bengaluru, Karnataka 560022",
    "placeId": "ChIJs0V4EBQ9rjsRbfK_dC7n2qo",
    "phone": "+91 80 2337 6039",
    "pincodes": [
      "560012",
      "560013",
      "560022",
      "560054",
      "560057",
      "560097"
    ],
    "coords": [
      77.5504,
      13.0252
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bengaluru North RTO, 3rd Floor, Shopping Complex, Railway Station Rd, Kamla Nehru. Extension, Yeswanthpur, Bengaluru, Karnataka 560022",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-05': {
    "code": "KA-05",
    "displayName": "Bengaluru South (Jayanagar / JP Nagar) RTO",
    "locality": "Jayanagar / JP Nagar, Bengaluru",
    "address": "Royal Park Residency Layout 2, JP Nagar 9th Phase, J. P. Nagar, Bengaluru, Karnataka 560108",
    "placeId": "ChIJTegPHX1rrjsR92_-UWXXnNk",
    "pincodes": [
      "560004",
      "560011",
      "560041",
      "560061",
      "560062",
      "560078",
      "560108"
    ],
    "coords": [
      77.56244,
      12.86481
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bengaluru South RTO, Royal Park Residency Layout 2, JP Nagar 9th Phase, J. P. Nagar, Bengaluru, Karnataka 560108",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-06': {
    "code": "KA-06",
    "displayName": "Tumkur RTO",
    "locality": "Tumakuru, Karnataka",
    "address": "L-8, Bangalore - Honavar Road Industrial Estate, Opp. Reserve Police Ground, Ashok Nagar, Tumakuru, Karnataka 572103",
    "placeId": "ChIJgWRpGDkssDsR9WLw89kKS8E",
    "phone": "0816-2278473",
    "contactSource": "https://tumkur.nic.in/en/regional-transport-office/",
    "pincodes": [
      "572103"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Tumkur RTO, L-8, Bangalore - Honavar Road Industrial Estate, Opp. Reserve Police Ground, Ashok Nagar, Tumakuru, Karnataka 572103",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-07': {
    "code": "KA-07",
    "displayName": "Kolar RTO",
    "locality": "Kolar, Karnataka",
    "address": "Office of the regional Transport Officer Saarige Soudha, Bangarpeta, Rahmat Nagar Main Rd, Kolar, Karnataka 563101",
    "placeId": "ChIJf4TF5FzwrTsRo9kBuPyH92Q",
    "phone": "08152-222039",
    "email": "rtoklr-ka@nic.in",
    "contactSource": "https://kolar.nic.in/en/officers/",
    "pincodes": [
      "563101"
    ],
    "coords": [
      78.13531,
      13.11944
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Kolar RTO, Office of the regional Transport Officer Saarige Soudha, Bangarpeta, Rahmat Nagar Main Rd, Kolar, Karnataka 563101",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-08': {
    "code": "KA-08",
    "displayName": "K G F ARTO",
    "locality": "KGF, Karnataka",
    "address": "near rto office, Kolar Gold Fields, Henry Colony, Robertson Pet, Karnataka 563118",
    "placeId": "ChIJH_gxZwnrrTsRNq_C_g4K6gE",
    "phone": "08153-260214",
    "contactSource": "https://kolar.nic.in/en/whoswho/venkatesulu-j/",
    "pincodes": [
      "563118"
    ],
    "coords": [
      78.25181,
      12.96931
    ],
    "coordStatus": "approximate",
    "mapsQuery": "K G F ARTO, near rto office, Kolar Gold Fields, Henry Colony, Robertson Pet, Karnataka 563118",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-09': {
    "code": "KA-09",
    "displayName": "Mysuru West RTO",
    "locality": "Lakshmipuram, Mysuru",
    "address": "MG Road, Chamarajapura, Chamarajapuram Mohalla, Lakshmipuram, Mysuru, Karnataka 570005",
    "placeId": "ChIJvWQ9cQdwrzsRKXiwe_k8ALY",
    "phone": "0821-2330364",
    "email": "rtomysw-ka@nic.in",
    "contactSource": "https://mysore.nic.in/en/service/driving-license/",
    "pincodes": [
      "570001",
      "570004",
      "570005",
      "570008"
    ],
    "coords": [
      76.64231,
      12.29869
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Mysuru West RTO, MG Road, Chamarajapura, Chamarajapuram Mohalla, Lakshmipuram, Mysuru, Karnataka 570005",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-10': {
    "code": "KA-10",
    "displayName": "Chamarajanagar RTO",
    "locality": "Chamarajanagar, Karnataka",
    "address": "Chamarajanagar, Karnataka 571313",
    "placeId": "ChIJ1983HJkxrzsROTJMfggbUFw",
    "phone": "+91 82262 22444",
    "pincodes": [
      "571313"
    ],
    "coords": [
      76.92931,
      11.90919
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Chamarajanagar RTO, Chamarajanagar, Karnataka 571313",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-11': {
    "code": "KA-11",
    "displayName": "Mandya RTO",
    "locality": "Mandya, Karnataka",
    "address": "RTO Rd, Subash Nagar, Mandya, Karnataka 571401",
    "placeId": "ChIJWQf7ouSgrzsRH806cXAkGr4",
    "pincodes": [
      "571401"
    ],
    "coords": [
      76.88481,
      12.52106
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Mandya RTO, RTO Rd, Subash Nagar, Mandya, Karnataka 571401",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-12': {
    "code": "KA-12",
    "displayName": "Madikeri RTO",
    "locality": "Madikeri, Karnataka",
    "address": "Abbey Falls Rd, Kalakeri Nidugane, Karnataka 571202",
    "placeId": "ChIJD8_WB5yqpTsRmZRmHTZ9mt0",
    "phone": "+91 82722 25785",
    "pincodes": [
      "571202"
    ],
    "coords": [
      75.72006,
      12.45169
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Madikeri RTO, Abbey Falls Rd, Kalakeri Nidugane, Karnataka 571202",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-13': {
    "code": "KA-13",
    "displayName": "Hassan RTO",
    "locality": "Hassan, Karnataka",
    "address": "Sri Rama Nagara, Hassan, Karnataka 573201",
    "placeId": "ChIJj7MutPhIpTsRkXcLN_YqjO4",
    "pincodes": [
      "573201"
    ],
    "coords": [
      76.13219,
      13.02156
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Hassan RTO, Sri Rama Nagara, Hassan, Karnataka 573201",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-14': {
    "code": "KA-14",
    "displayName": "Shimoga RTO",
    "locality": "Shivamogga, Karnataka",
    "address": "Police Station, Sowlang Road, Old D.C Office Compound, Basavanagudi, near Jayanagara, Shivamogga, Karnataka 577201",
    "placeId": "ChIJ2096ISqpuzsRl66P3cz_UkU",
    "pincodes": [
      "577201"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Shimoga RTO, Police Station, Sowlang Road, Old D.C Office Compound, Basavanagudi, near Jayanagara, Shivamogga, Karnataka 577201",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-15': {
    "code": "KA-15",
    "displayName": "Sagar ARTO",
    "locality": "Sagar, Karnataka",
    "address": "RTO SAGAR, Ikkeri Road, Shimoga District, behind SMP, Sagara, Karnataka 577401",
    "placeId": "ChIJ-efbOSSLuzsRomR0UXlb7ds",
    "pincodes": [
      "577401"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Sagar ARTO, RTO SAGAR, Ikkeri Road, Shimoga District, behind SMP, Sagara, Karnataka 577401",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-16': {
    "code": "KA-16",
    "displayName": "Chitradurga RTO",
    "locality": "Chitradurga, Karnataka",
    "address": "NH Service Rd, Maniyur, Chitradurga, Karnataka 577501",
    "placeId": "ChIJDaODQh11ujsRTDWStUe_vcY",
    "email": "rtoctg-ka@nic.in",
    "contactSource": "https://chitradurga.nic.in/en/directory/regional-transport-office-chitradurga/",
    "pincodes": [
      "577501"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Chitradurga RTO, NH Service Rd, Maniyur, Chitradurga, Karnataka 577501",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-17': {
    "code": "KA-17",
    "displayName": "Davanagere RTO",
    "locality": "Davanagere, Karnataka",
    "address": "Regional Transport Office (Rto)Davanagere, Kondajji Rd, B Block, Devaraj Urs Layout, Devaraj Urs Badavane, Davangere, Karnataka 577006",
    "placeId": "ChIJr11mvo4lujsRLsgn3zNvxmA",
    "phone": "+91 81922 59848",
    "pincodes": [
      "577006"
    ],
    "coords": [
      75.90694,
      14.47881
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Davanagere RTO, Regional Transport Office (Rto)Davanagere, Kondajji Rd, B Block, Devaraj Urs Layout, Devaraj Urs Badavane, Davangere, Karnataka 577006",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-18': {
    "code": "KA-18",
    "displayName": "Chikamanglur RTO",
    "locality": "Chikkamagaluru, Karnataka",
    "address": "KM Rd, Chikkamagaluru, Karnataka 577102",
    "placeId": "ChIJp6Z0YRzaujsRQ3WR0l6eXWs",
    "phone": "+91 82622 20366",
    "pincodes": [
      "577102"
    ],
    "coords": [
      75.81131,
      13.33944
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Chikamanglur RTO, KM Rd, Chikkamagaluru, Karnataka 577102",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-19': {
    "code": "KA-19",
    "displayName": "Mangaluru RTO",
    "locality": "Nehru Maidan / Attavar, Mangaluru",
    "address": "Maidan Rd, opp. Nehru Maidan, Attavar, Mangaluru, Karnataka 575001",
    "placeId": "ChIJxyV6cLJbozsRO5t_UvzWZy0",
    "pincodes": [
      "575001",
      "575002",
      "575003",
      "575004"
    ],
    "coords": [
      74.8436,
      12.8664
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Mangalore RTO, Maidan Rd, opp. Nehru Maidan, Attavar, Mangaluru, Karnataka 575001",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-20': {
    "code": "KA-20",
    "displayName": "Udupi RTO",
    "locality": "Udupi, Karnataka",
    "address": "PRESS CORNER, Dr VS Acharya Rd, opp. Rajatadri, Manipal, Saralebettu, Udupi, Karnataka 576104",
    "placeId": "ChIJZaYw2FOjvDsRuLAm4QRo9WU",
    "phone": "0820-2575137",
    "email": "rto-udp-ka@nic.in",
    "contactSource": "https://udupi.nic.in/en/ddmp-sample/",
    "pincodes": [
      "576104"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Udupi RTO, PRESS CORNER, Dr VS Acharya Rd, opp. Rajatadri, Manipal, Saralebettu, Udupi, Karnataka 576104",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-21': {
    "code": "KA-21",
    "displayName": "Puttur RTO",
    "locality": "Puttur, Karnataka",
    "address": "RTO, Nehru Nagar - Bannur - Haradi Rd, Bannur, Puttur, Karnataka 574201",
    "placeId": "ChIJad5oDpm9pDsR1nrBFjS6VcE",
    "pincodes": [
      "574201"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Puttur RTO, RTO, Nehru Nagar - Bannur - Haradi Rd, Bannur, Puttur, Karnataka 574201",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-22': {
    "code": "KA-22",
    "displayName": "Regional Transport Office Belagavi",
    "locality": "Belagavi, Karnataka",
    "address": "590016, New RTO Office, Shivaji Nagar, Belagavi Cantonment, Karnataka 590016",
    "placeId": "ChIJYwmnG7dmvzsRSKmgnpwVF2c",
    "pincodes": [
      "590016"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Regional Transport Office Belagavi, 590016, New RTO Office, Shivaji Nagar, Belagavi Cantonment, Karnataka 590016",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-23': {
    "code": "KA-23",
    "displayName": "Chikkodi RTO",
    "locality": "Chikkodi, Karnataka",
    "address": "Chikodi RTO, Nippani - Mudhol Rd, Chikkodi, Karnataka 591201",
    "placeId": "ChIJ02xh6STqwDsRCl4giUzX1d8",
    "pincodes": [
      "591201"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Chikkodi RTO, Chikodi RTO, Nippani - Mudhol Rd, Chikkodi, Karnataka 591201",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-24': {
    "code": "KA-24",
    "displayName": "Bailhongal RTO",
    "locality": "Bailhongal, Karnataka",
    "address": "road, behind Carmel school, Devalapur, Bailhongal, Karnataka 591102",
    "placeId": "ChIJ-fwwbHFPvzsRN9-v4O0Fhrc",
    "pincodes": [
      "591102"
    ],
    "coords": [
      74.83869,
      15.80119
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bailhongal RTO, road, behind Carmel school, Devalapur, Bailhongal, Karnataka 591102",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-25': {
    "code": "KA-25",
    "displayName": "Dharwad West RTO",
    "locality": "Dharwad, Karnataka",
    "address": "Hubballi - Dharwad Rd, Navanagar, Dharwad, Hubballi, Karnataka 580025",
    "placeId": "ChIJ1dtsMXDRuDsRVOCu86KRwfs",
    "phone": "+91 836 223 3929",
    "pincodes": [
      "580025"
    ],
    "coords": [
      75.07519,
      15.40106
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Dharwad West RTO, Hubballi - Dharwad Rd, Navanagar, Dharwad, Hubballi, Karnataka 580025",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-26': {
    "code": "KA-26",
    "displayName": "Gadag RTO",
    "locality": "Gadag, Karnataka",
    "address": "Regional Transport Office Gadag, 3739, Pandurangapur, Karnataka 582103",
    "placeId": "ChIJVUxGUxH8uDsR27TSGauGlxA",
    "phone": "08372-237078",
    "contactSource": "https://gadag.nic.in/en/directory/",
    "pincodes": [
      "582103"
    ],
    "coords": [
      75.60381,
      15.38444
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Gadag RTO, Regional Transport Office Gadag, 3739, Pandurangapur, Karnataka 582103",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-27': {
    "code": "KA-27",
    "displayName": "Haveri RTO",
    "locality": "Haveri, Karnataka",
    "address": "OLD, PB Rd, Netaji Nagar, Vidya Nagar, Haveri, Karnataka 581110",
    "placeId": "ChIJkcJxWqFpuTsRbCkDL1qdI-8",
    "pincodes": [
      "581110"
    ],
    "coords": [
      75.37794,
      14.81719
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Haveri RTO, OLD, PB Rd, Netaji Nagar, Vidya Nagar, Haveri, Karnataka 581110",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-28': {
    "code": "KA-28",
    "displayName": "Bijapur RTO",
    "locality": "Vijayapura, Karnataka",
    "address": "Bagalkot Rd, Bammanajogi, Vijayapura, Karnataka 586109",
    "placeId": "ChIJ20dRdWFVxjsR8NOgXWLOVwI",
    "pincodes": [
      "586109"
    ],
    "coords": [
      75.71681,
      16.81356
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bijapur RTO, Bagalkot Rd, Bammanajogi, Vijayapura, Karnataka 586109",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-29': {
    "code": "KA-29",
    "displayName": "Bagalkot RTO",
    "locality": "Bagalkot, Karnataka",
    "address": "Regional Transport Office, Vidayagiri, Bagalkot, Karnataka 587103",
    "placeId": "ChIJo8cnXBx5xzsREA1T28iMT8g",
    "pincodes": [
      "587103"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bagalkot RTO, Regional Transport Office, Vidayagiri, Bagalkot, Karnataka 587103",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-30': {
    "code": "KA-30",
    "displayName": "Karwar RTO",
    "locality": "Karwar, Karnataka",
    "address": "opp. to rock garden, Kodibag, Karwar, Karnataka 581301",
    "placeId": "ChIJiW6GjctgvjsR-zmRkgR4emA",
    "pincodes": [
      "581301"
    ],
    "coords": [
      74.12819,
      14.81819
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Karwar RTO, opp. to rock garden, Kodibag, Karwar, Karnataka 581301",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-31': {
    "code": "KA-31",
    "displayName": "Sirsi RTO",
    "locality": "Sirsi, Karnataka",
    "address": "Sirsi, Karnataka 581402",
    "placeId": "ChIJ--yveQCvvjsR0xAfTNTnrvc",
    "pincodes": [
      "581402"
    ],
    "coords": [
      74.84906,
      14.62419
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Sirsi RTO, Sirsi, Karnataka 581402",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-32': {
    "code": "KA-32",
    "displayName": "Kalaburagi RTO",
    "locality": "Kalaburagi, Karnataka",
    "address": "Public Garden Rd, Halbarga, Brhampur, Kalaburagi, Karnataka 585103",
    "placeId": "ChIJXeMggGzHyDsRLz_afx_aGDI",
    "pincodes": [
      "585103"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Kalaburagi RTO, Public Garden Rd, Halbarga, Brhampur, Kalaburagi, Karnataka 585103",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-33': {
    "code": "KA-33",
    "displayName": "Yadgiri RTO",
    "locality": "Yadgir, Karnataka",
    "address": "Yadagiri - Chittapur Rd, Yadgiri, Karnataka 585202",
    "placeId": "ChIJrZHzk8dTyDsRs1uhq3Ljcmc",
    "email": "rtoydgr-ka@nic.in",
    "contactSource": "https://yadgir.nic.in/en/contact-directory-2/",
    "pincodes": [
      "585202"
    ],
    "coords": [
      77.12606,
      16.75331
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Yadgiri RTO, Yadagiri - Chittapur Rd, Yadgiri, Karnataka 585202",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-34': {
    "code": "KA-34",
    "displayName": "Bellary RTO",
    "locality": "Ballari, Karnataka",
    "address": "Bellary Hospet Road, Cantonment, Ballari, Karnataka 583104",
    "placeId": "ChIJny85XsYTtzsR1tfPZWwW2KE",
    "phone": "+91 83922 40048",
    "pincodes": [
      "583104"
    ],
    "coords": [
      76.89931,
      15.14756
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bellary RTO, Bellary Hospet Road, Cantonment, Ballari, Karnataka 583104",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-35': {
    "code": "KA-35",
    "displayName": "Hospet RTO",
    "locality": "Hospet, Karnataka",
    "address": "Hosapete, Karnataka 583203",
    "placeId": "ChIJIzS8c6XWuTsRtR2KwKEUEO4",
    "pincodes": [
      "583203"
    ],
    "coords": [
      76.37706,
      15.25769
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Hospet RTO, Hosapete, Karnataka 583203",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-36': {
    "code": "KA-36",
    "displayName": "Raichur RTO",
    "locality": "Raichur, Karnataka",
    "address": "Mantralayam Road, Raichur",
    "placeId": "ChIJhb_nhJDXyTsRDdkCMOiOav4",
    "phone": "08532-223094",
    "email": "rtorcr-ka@nic.in",
    "contactSource": "https://raichur.nic.in/en/department/rto-contact-en/",
    "pincodes": [],
    "coordStatus": "approximate",
    "mapsQuery": "Raichur RTO, Mantralayam Road, Raichur",
    "sourceNote": "District directory address differs from the map listing. Call before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-37': {
    "code": "KA-37",
    "displayName": "Koppal RTO",
    "locality": "Koppal, Karnataka",
    "address": "KA37 kargil malayya petrol bank back said 3rd cross, Koppal, Karnataka 583231",
    "placeId": "ChIJWwme387LuTsRcua_5Ork2bo",
    "pincodes": [
      "583231"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Koppal RTO, KA37 kargil malayya petrol bank back said 3rd cross, Koppal, Karnataka 583231",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-38': {
    "code": "KA-38",
    "displayName": "Bidar RTO",
    "locality": "Bidar, Karnataka",
    "address": "Shop No 17, Housing Board complex, New RTO office, Naubad, Bidar, Karnataka 585404",
    "placeId": "ChIJexoZO1DBzjsROOlGqviIFmc",
    "pincodes": [
      "585404"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bidar RTO, Shop No 17, Housing Board complex, New RTO office, Naubad, Bidar, Karnataka 585404",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-39': {
    "code": "KA-39",
    "displayName": "Bhalki ARTO",
    "locality": "Bhalki, Karnataka",
    "address": "humnabad road, Bhalki, Karnataka 585413",
    "placeId": "ChIJv8rntjvgzjsRyJbTOSW9PrY",
    "pincodes": [
      "585413"
    ],
    "coords": [
      77.21006,
      18.03169
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bhalki ARTO, humnabad road, Bhalki, Karnataka 585413",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-40': {
    "code": "KA-40",
    "displayName": "Chickaballapur RTO",
    "locality": "Chikkaballapur, Karnataka",
    "address": "Chithravathi cross, NH 44, Chikkaballapur, Honnenahalli, Karnataka 562101",
    "placeId": "ChIJaWRon9nvsTsR6OafbLA9ziA",
    "email": "rtocbpr-ka@nic.in",
    "contactSource": "https://chikkaballapur.nic.in/en/department/regional-transport-office/",
    "pincodes": [
      "562101"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Chickaballapur RTO, Chithravathi cross, NH 44, Chikkaballapur, Honnenahalli, Karnataka 562101",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-41': {
    "code": "KA-41",
    "displayName": "Jnanabharathi RTO Office",
    "locality": "Rajarajeshwari Nagar / Jnanabharathi, Bengaluru",
    "address": "RTO Office Vishweshwaraiah Layout, Railway Mens Employees Layout 2nd stage, SMV, Railway Layout, Jnana Ganga Nagar, Bengaluru, Karnataka",
    "placeId": "ChIJH3vGAxk_rjsRfNnJRy5HoDs",
    "pincodes": [
      "560056",
      "560059",
      "560060",
      "560072",
      "560098",
      "560110"
    ],
    "coords": [
      77.48731,
      12.96144
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Jnanabharathi RTO, RTO Office Vishweshwaraiah Layout, Railway Mens Employees Layout 2nd stage, SMV, Railway Layout, Jnana Ganga Nagar, Bengaluru, Karnataka",
    "sourceNote": "Postal codes vary across listings. Check the office location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-42': {
    "code": "KA-42",
    "displayName": "Ramanagar RTO",
    "locality": "Ramanagara, Karnataka",
    "address": "SH17, Vijaya Nagar, Ramanagara, Karnataka 562159",
    "placeId": "ChIJTTq2gYZOrjsRENH71h8vuyA",
    "pincodes": [
      "562159"
    ],
    "coords": [
      77.29519,
      12.73169
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Ramanagar RTO, SH17, Vijaya Nagar, Ramanagara, Karnataka 562159",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-43': {
    "code": "KA-43",
    "displayName": "Devanahalli ARTO",
    "locality": "Devanahalli, Karnataka",
    "address": "Assistant Regional Transport Office, taluk, NH 44, Rani Cross(Nandi Cross), Devanahalli, Devanahalli Town, Karnataka 562110",
    "placeId": "ChIJq6oa1erisTsR3I3r1raMIsc",
    "pincodes": [
      "562110"
    ],
    "coords": [
      77.71881,
      13.26794
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Devanahalli ARTO, Assistant Regional Transport Office, taluk, NH 44, Rani Cross(Nandi Cross), Devanahalli, Devanahalli Town, Karnataka 562110",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-44': {
    "code": "KA-44",
    "displayName": "Tiptur ARTO",
    "locality": "Tiptur, Karnataka",
    "address": "Krishna Raja Extension, Tiptur, Karnataka 572201",
    "placeId": "ChIJPZ5Fv7YAsDsRyi92GFcospg",
    "pincodes": [
      "572201"
    ],
    "coords": [
      76.47481,
      13.26469
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Tiptur ARTO, Krishna Raja Extension, Tiptur, Karnataka 572201",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-45': {
    "code": "KA-45",
    "displayName": "Hunsur ARTO",
    "locality": "Hunsur, Karnataka",
    "address": "Hunsur, Karnataka 571105",
    "placeId": "ChIJmXsbGCmFpTsRhhuZatX1Zbs",
    "phone": "0822-2252699",
    "contactSource": "https://mysore.nic.in/en/service/driving-license/",
    "pincodes": [
      "571105"
    ],
    "coords": [
      76.27931,
      12.31319
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Hunsur ARTO, Hunsur, Karnataka 571105",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-46': {
    "code": "KA-46",
    "displayName": "Sakaleshpura ARTO",
    "locality": "Sakleshpur, Karnataka",
    "address": "Sakleshpur, Hassan, NH-48, Mangalore Bangalore High, Hassan, Hassan, Karnataka 573134",
    "placeId": "ChIJFVrOZwkmpTsRKj9UiHDaft4",
    "pincodes": [
      "573134"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Sakaleshpura ARTO, Sakleshpur, Hassan, NH-48, Mangalore Bangalore High, Hassan, Hassan, Karnataka 573134",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-47': {
    "code": "KA-47",
    "displayName": "Honnavar ARTO",
    "locality": "Honnavar, Karnataka",
    "address": "1267, Honavar-Areangadi Rd, Honnavar, Karki, Karnataka 581334",
    "placeId": "ChIJn0fXHR47vDsR0Mv356SwSu0",
    "phone": "+91 83872 20033",
    "pincodes": [
      "581334"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Honnavar ARTO, 1267, Honavar-Areangadi Rd, Honnavar, Karki, Karnataka 581334",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-48': {
    "code": "KA-48",
    "displayName": "Jamkhandi ARTO",
    "locality": "Jamkhandi, Karnataka",
    "address": "Siddapur, Karnataka 587301",
    "placeId": "ChIJ9ZSspoY-xzsRoGm83rG_0E8",
    "pincodes": [
      "587301"
    ],
    "coords": [
      75.28906,
      16.47306
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Jamkhandi ARTO, Siddapur, Karnataka 587301",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-49': {
    "code": "KA-49",
    "displayName": "Gokak ARTO",
    "locality": "Gokak, Karnataka",
    "address": "Gokak, Karnataka 591307",
    "placeId": "ChIJjW_xJNaxwDsRrE1NCeNusrE",
    "pincodes": [
      "591307"
    ],
    "coords": [
      74.84994,
      16.15969
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Gokak ARTO, Gokak, Karnataka 591307",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-50': {
    "code": "KA-50",
    "displayName": "Yelahanka RTO Office",
    "locality": "Yelahanka, Bengaluru",
    "address": "Survey no 111, 649, Yelahanka, Singanayakanahalli, Karnataka 560119",
    "placeId": "ChIJ24RORfkhrjsRcJTw6-EFs74",
    "phone": "+91 80 2972 9909",
    "pincodes": [
      "560063",
      "560064",
      "560092",
      "560106",
      "560119"
    ],
    "coords": [
      77.5714,
      13.1282
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Yalahanka RTO, Survey no 111, 649, Yelahanka, Singanayakanahalli, Karnataka 560119",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-51': {
    "code": "KA-51",
    "displayName": "Electronic City RTO Office",
    "locality": "BTM 4th Stage / Electronic City, Bengaluru",
    "address": "BTM 4th stage, 5th Main Rd, Vijaya Bank Layout, Devarachikkana Halli, Bengaluru, Karnataka 560076",
    "placeId": "ChIJc8PWLK9srjsR3j3Hwgip3_4",
    "phone": "+91 80 2991 1921",
    "pincodes": [
      "560076",
      "560083",
      "560099",
      "560100",
      "560105"
    ],
    "coords": [
      77.6114,
      12.8933
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Electronic City RTO, BTM 4th stage, 5th Main Rd, Vijaya Bank Layout, Devarachikkana Halli, Bengaluru, Karnataka 560076",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-52': {
    "code": "KA-52",
    "displayName": "Nelamangala RTO",
    "locality": "Nelamangala, Karnataka",
    "address": "Nelamangala Rto Office, Gowdahalli, Karnataka 562162",
    "placeId": "ChIJHRCjvOclrjsR9W0wB6Y-jcY",
    "pincodes": [
      "562162"
    ],
    "coords": [
      77.43444,
      13.05356
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Nelamangala RTO, Nelamangala Rto Office, Gowdahalli, Karnataka 562162",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-53': {
    "code": "KA-53",
    "displayName": "Krishnarajapuram (KR Puram) RTO",
    "locality": "KR Puram / Whitefield, Bengaluru",
    "address": "166, Old Madras Rd, Hosabasavanapura, Medahalli, Bengaluru, Karnataka 560049",
    "placeId": "ChIJMfYLAUwQrjsRfkxoILtJoDc",
    "pincodes": [
      "560036",
      "560037",
      "560048",
      "560049",
      "560066",
      "560067"
    ],
    "coords": [
      77.71656,
      13.02319
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Krishnarajapuram RTO, 166, Old Madras Rd, Hosabasavanapura, Medahalli, Bengaluru, Karnataka 560049",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-54': {
    "code": "KA-54",
    "displayName": "Nagamangala RTO",
    "locality": "Nagamangala, Karnataka",
    "address": "SH 85, Nagamangala, Karnataka 571432",
    "placeId": "ChIJow1Ro5aUrzsRLOzBINxNTDI",
    "pincodes": [
      "571432"
    ],
    "coords": [
      76.75081,
      12.80781
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Nagamangala RTO, SH 85, Nagamangala, Karnataka 571432",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-55': {
    "code": "KA-55",
    "displayName": "Mysuru East RTO",
    "locality": "Mysuru, Karnataka",
    "address": "Ring Road, Sathgalli, Hale Kesare, Mysuru 570019",
    "placeId": "ChIJa9UiFLRxrzsRY29QbA0OMNE",
    "phone": "0821-2330364",
    "email": "rtomyse-ka@nic.in",
    "contactSource": "https://mysore.nic.in/en/service/driving-license/",
    "pincodes": [
      "570019"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Mysuru East RTO, Ring Road, Sathgalli, Hale Kesare, Mysuru 570019",
    "sourceNote": "District directory lists Triveni Circle. The map listing differs. Call before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-56': {
    "code": "KA-56",
    "displayName": "Basavakalyan ARTO",
    "locality": "Basavakalyan, Karnataka",
    "address": "NH 65, Sastapur, Kouiyal, Karnataka 585327",
    "placeId": "ChIJ17wAjdA7zzsRRf4nLR77hSk",
    "pincodes": [
      "585327"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Basavakalyan ARTO, NH 65, Sastapur, Kouiyal, Karnataka 585327",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-57': {
    "code": "KA-57",
    "displayName": "Stu And Autorikshaw, Shanthinagar RTO",
    "locality": "Shanthinagar, Bengaluru",
    "address": "KSRTC Colony, Shanti Nagar, Bengaluru, Karnataka 560027",
    "placeId": "ChIJQ6_kns8VrjsRO-4ImLKTZpI",
    "pincodes": [
      "560027"
    ],
    "coords": [
      77.59756,
      12.95344
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Stu And Autorikshaw, Shanthinagar RTO, KSRTC Colony, Shanti Nagar, Bengaluru, Karnataka 560027",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-59': {
    "code": "KA-59",
    "displayName": "Chandapura, Bengaluru RTO",
    "locality": "Chandapura, Karnataka",
    "address": "Survey No 193 & 194, Chandapura- Anekal Rd, Byagadadenahalli, Marsur, Karnataka 562166",
    "placeId": "ChIJ9_vlBFlurjsRig3PcbAMFkM",
    "phone": "+91 80 2782 7265",
    "pincodes": [
      "562166"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Chandapura, Bengaluru RTO, Survey No 193 & 194, Chandapura- Anekal Rd, Byagadadenahalli, Marsur, Karnataka 562166",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-63': {
    "code": "KA-63",
    "displayName": "Dharwad East RTO",
    "locality": "Hubballi, Karnataka",
    "address": "Gabbur, Hubballi, Karnataka 580028",
    "placeId": "ChIJYZw6UwDXuDsRm_P26l3VHNY",
    "pincodes": [
      "580028"
    ],
    "coords": [
      75.14456,
      15.31094
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Dharwad East RTO, Gabbur, Hubballi, Karnataka 580028",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-64': {
    "code": "KA-64",
    "displayName": "Madhugiri, Tumakuru ARTO",
    "locality": "Madhugiri, Karnataka",
    "address": "road, GBN Rd, Madhugiri, Karnataka 572132",
    "placeId": "ChIJi56KG7W1sTsRS0iYxvAWlqw",
    "pincodes": [
      "572132"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Madhugiri, Tumakuru ARTO, road, GBN Rd, Madhugiri, Karnataka 572132",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-65': {
    "code": "KA-65",
    "displayName": "Dandeli ARTO",
    "locality": "Dandeli, Karnataka",
    "address": "Dandeli, Karnataka 581325",
    "placeId": "ChIJt6P9kgwgvzsROtCWgpyfWU8",
    "pincodes": [
      "581325"
    ],
    "coords": [
      74.61969,
      15.26581
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Dandeli ARTO, Dandeli, Karnataka 581325",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-66': {
    "code": "KA-66",
    "displayName": "Tarikere, Chikkamagaluru ARTO",
    "locality": "Tarikere, Karnataka",
    "address": "Tarikere, Karnataka 577228",
    "placeId": "ChIJ-a9IdJ78ujsR1cbSlpcGb7A",
    "phone": "+91 82612 23888",
    "pincodes": [
      "577228"
    ],
    "coords": [
      75.80519,
      13.71406
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Tarikere, Chikkamagaluru ARTO, Tarikere, Karnataka 577228",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-67': {
    "code": "KA-67",
    "displayName": "Chintamani ARTO",
    "locality": "Chintamani, Karnataka",
    "address": "Chorapalli, Konappalli, Karnataka 563125",
    "placeId": "ChIJXSS-XQADsjsRW4-kzoOyNu4",
    "pincodes": [
      "563125"
    ],
    "coords": [
      78.01544,
      13.40806
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Chintamani ARTO, Chorapalli, Konappalli, Karnataka 563125",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-68': {
    "code": "KA-68",
    "displayName": "Ranibennur ARTO",
    "locality": "Ranebennur, Karnataka",
    "address": "1st Cross St, Sangolli Rayanna Nagar, Maruti Nagar, Ranebennur, Karnataka 581115",
    "placeId": "ChIJA8FLedZ9uTsRnv5lJe11TxQ",
    "pincodes": [
      "581115"
    ],
    "coords": [
      75.61844,
      14.62106
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Ranibennur ARTO, 1st Cross St, Sangolli Rayanna Nagar, Maruti Nagar, Ranebennur, Karnataka 581115",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-69': {
    "code": "KA-69",
    "displayName": "Ramdurga ARTO",
    "locality": "Ramdurg, Karnataka",
    "address": "near Mini Vidhana Soudha, Radhapurpeth, Ramdurg, Karnataka 591123",
    "placeId": "ChIJ21dw9SOhuDsRsj7TNwEQXX8",
    "pincodes": [
      "591123"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Ramdurga ARTO, near Mini Vidhana Soudha, Radhapurpeth, Ramdurg, Karnataka 591123",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-70': {
    "code": "KA-70",
    "displayName": "Bantwala ARTO",
    "locality": "Bantwal, Karnataka",
    "address": "State Highway 101, Melkar, Bantwal, Karnataka 574231",
    "placeId": "ChIJ7eEQCpumpDsRsX-lp8TpQPU",
    "pincodes": [
      "574231"
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Bantwala ARTO, State Highway 101, Melkar, Bantwal, Karnataka 574231",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },
  'KA-71': {
    "code": "KA-71",
    "displayName": "Athani ARTO",
    "locality": "Athani, Karnataka",
    "address": "SH31, Sankonatti, Athani Rural, Karnataka 591304",
    "placeId": "ChIJqchZcp8rxzsRG7ZI1N2yxRI",
    "pincodes": [
      "591304"
    ],
    "coords": [
      75.05319,
      16.70756
    ],
    "coordStatus": "approximate",
    "mapsQuery": "Athani ARTO, SH31, Sankonatti, Athani Rural, Karnataka 591304",
    "sourceNote": "Map listing. Confirm the counter location before travelling.",
    "lastVerified": "2026-12-28"
  },

  'MH-01': {
    code: 'MH-01',
    displayName: 'Mumbai Central (Tardeo) RTO',
    locality: 'Tardeo, South Mumbai',
    address: 'Old Bodyguard Lane, Tulsiwadi, Tardeo, Mumbai, Maharashtra 400034',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Fri (2nd & 4th Sat Closed)',
    pincodes: ['400001', '400004', '400007', '400011', '400018', '400034'],
    coords: [72.8152, 18.9708],
    coordStatus: 'verified',
    mapsQuery: 'Tardeo RTO Office MH-01 Mumbai',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'MH-02': {
    code: 'MH-02',
    displayName: 'Mumbai West (Andheri) RTO',
    locality: 'Andheri West, Mumbai',
    address: 'D-111, Ambivali Village, Versova Road, Andheri West, Mumbai, Maharashtra 400053',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Fri (2nd & 4th Sat Closed)',
    pincodes: ['400049', '400050', '400052', '400053', '400058', '400061'],
    coords: [72.8286, 19.1286],
    coordStatus: 'verified',
    mapsQuery: 'Andheri RTO Office MH-02 Mumbai',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'MH-03': {
    code: 'MH-03',
    displayName: 'Mumbai East (Wadala) RTO',
    locality: 'Wadala, Mumbai',
    address: 'B-2, Wadala Truck Terminal, Antop Hill, Wadala, Mumbai, Maharashtra 400037',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['400014', '400022', '400031', '400037', '400070'],
    coords: [72.8669, 19.0268],
    coordStatus: 'approximate',
    mapsQuery: 'Wadala RTO Office MH-03 Mumbai',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'MH-12': {
    code: 'MH-12',
    displayName: 'Pune Regional Transport Office',
    locality: 'Sangam Bridge, Pune',
    address: '38, Dr. Ambedkar Road, Near Sangam Bridge, Pune, Maharashtra 411001',
    timings: '9:45 AM to 5:30 PM',
    workingDays: 'Mon to Fri (2nd & 4th Sat Closed)',
    pincodes: ['411001', '411004', '411005', '411007', '411014', '411038'],
    coords: [73.8669, 18.5299],
    coordStatus: 'verified',
    mapsQuery: 'Pune RTO Office MH-12 Sangam Bridge',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'MH-14': {
    code: 'MH-14',
    displayName: 'Pimpri-Chinchwad RTO',
    locality: 'Nigdi / Pradhikaran, Pimpri-Chinchwad',
    address: 'Sector 24, Pradhikaran, Nigdi, Pimpri-Chinchwad, Maharashtra 411044',
    timings: '9:45 AM to 5:30 PM',
    workingDays: 'Mon to Fri (2nd & 4th Sat Closed)',
    pincodes: ['411018', '411019', '411026', '411033', '411035', '411044'],
    coords: [73.7765, 18.6531],
    coordStatus: 'verified',
    mapsQuery: 'Pimpri Chinchwad RTO Office MH-14',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'DL-01': {
    code: 'DL-01',
    displayName: 'Delhi North (Mall Road) Zonal Office',
    locality: 'Civil Lines / Mall Road, North Delhi',
    address: '5/9, Under Hill Road, Civil Lines, Delhi 110054',
    timings: '8:30 AM to 5:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['110007', '110009', '110033', '110054'],
    coords: [77.2241, 28.6852],
    coordStatus: 'verified',
    mapsQuery: 'Mall Road RTO DL-01 Civil Lines Delhi',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'DL-03': {
    code: 'DL-03',
    displayName: 'Delhi South (Sheikh Sarai) Zonal Office',
    locality: 'Sheikh Sarai, South Delhi',
    address: 'Sheikh Sarai Phase II, Near Triveni Complex, New Delhi 110017',
    timings: '8:30 AM to 5:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['110016', '110017', '110019', '110024', '110048', '110049'],
    coords: [77.2266, 28.5363],
    coordStatus: 'verified',
    mapsQuery: 'Sheikh Sarai RTO DL-03 New Delhi',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'DL-07': {
    code: 'DL-07',
    displayName: 'Delhi East (Mayur Vihar) Zonal Office',
    locality: 'Mayur Vihar Phase I, East Delhi',
    address: 'Mayur Vihar Phase I, Opposite Chilla Sports Complex, Delhi 110091',
    timings: '8:30 AM to 5:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['110091', '110092', '110096'],
    coords: [77.3025, 28.6041],
    coordStatus: 'verified',
    mapsQuery: 'Mayur Vihar RTO DL-07 Delhi',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'DL-10': {
    code: 'DL-10',
    displayName: 'Delhi West (Raja Garden) Zonal Office',
    locality: 'Raja Garden, West Delhi',
    address: 'Plot No. 2, District Centre, Janakpuri / Raja Garden, New Delhi 110027',
    timings: '8:30 AM to 5:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['110015', '110018', '110027', '110058'],
    coords: [77.1225, 28.6512],
    coordStatus: 'verified',
    mapsQuery: 'Raja Garden RTO DL-10 Delhi',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'TN-01': {
    code: 'TN-01',
    displayName: 'Chennai Central (Ayanavaram) RTO',
    locality: 'Ayanavaram, Chennai',
    address: 'No. 28, Anderson Road, Ayanavaram, Chennai, Tamil Nadu 600023',
    timings: '10:00 AM to 5:45 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['600003', '600007', '600010', '600012', '600023'],
    coords: [80.2314, 13.0982],
    coordStatus: 'verified',
    mapsQuery: 'RTO Chennai Central Ayanavaram TN-01',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'TN-07': {
    code: 'TN-07',
    displayName: 'Chennai South (Thiruvanmiyur) RTO',
    locality: 'Thiruvanmiyur, Chennai',
    address: 'No. 55, 2nd Main Road, Thiruvanmiyur, Chennai, Tamil Nadu 600041',
    timings: '10:00 AM to 5:45 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['600020', '600041', '600090', '600096', '600113'],
    coords: [80.2587, 12.9838],
    coordStatus: 'verified',
    mapsQuery: 'RTO Chennai South Thiruvanmiyur TN-07',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'TN-09': {
    code: 'TN-09',
    displayName: 'Chennai West (K.K. Nagar) RTO',
    locality: 'K.K. Nagar, Chennai',
    address: 'No. 142, P.T. Rajan Salai, K.K. Nagar, Chennai, Tamil Nadu 600078',
    timings: '10:00 AM to 5:45 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['600024', '600026', '600078', '600083', '600092'],
    coords: [80.2078, 13.0402],
    coordStatus: 'verified',
    mapsQuery: 'RTO Chennai West KK Nagar TN-09',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'TN-37': {
    code: 'TN-37',
    displayName: 'Coimbatore South RTO',
    locality: 'Peelamedu, Coimbatore',
    address: 'Balasundaram Road, Near RTO Office, Coimbatore, Tamil Nadu 641018',
    timings: '10:00 AM to 5:45 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['641004', '641005', '641014', '641018', '641045'],
    coords: [76.9825, 11.0085],
    coordStatus: 'verified',
    mapsQuery: 'Coimbatore South RTO TN-37',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'TS-09': {
    code: 'TS-09',
    aliases: ['TG-09'],
    displayName: 'Hyderabad Central (Khairatabad) RTA',
    locality: 'Khairatabad, Hyderabad',
    address: 'Transport Bhavan, Somajiguda Circle, Khairatabad, Hyderabad, Telangana 500082',
    timings: '10:30 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd Sat Closed)',
    pincodes: ['500001', '500004', '500029', '500034', '500082'],
    coords: [78.4583, 17.4191],
    coordStatus: 'verified',
    mapsQuery: 'RTA Khairatabad Hyderabad TS-09 TG-09',
    sourceNote: 'Curated from Telangana Transport Dept & public listings',
    lastVerified: '2026-12',
  },
  'TS-07': {
    code: 'TS-07',
    aliases: ['TG-07'],
    displayName: 'Ranga Reddy (Attapur / Kondapur) RTA',
    locality: 'Attapur / Kondapur, Hyderabad',
    address: 'Pillar No. 143, PVNR Expressway, Attapur, Hyderabad, Telangana 500048',
    timings: '10:30 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd Sat Closed)',
    pincodes: ['500032', '500048', '500081', '500084', '500089'],
    coords: [78.4316, 17.3672],
    coordStatus: 'verified',
    mapsQuery: 'RTA Attapur Ranga Reddy TS-07 Hyderabad',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'GJ-01': {
    code: 'GJ-01',
    displayName: 'Ahmedabad RTO (Subhash Bridge)',
    locality: 'Subhash Bridge, Ahmedabad',
    address: 'Subhash Bridge Circle, Near Sabarmati Riverfront, Ahmedabad, Gujarat 380027',
    timings: '10:30 AM to 6:10 PM',
    workingDays: 'Mon to Fri (2nd & 4th Sat Closed)',
    pincodes: ['380001', '380006', '380009', '380013', '380015', '380027'],
    coords: [72.5819, 23.0637],
    coordStatus: 'verified',
    mapsQuery: 'RTO Ahmedabad GJ-01 Subhash Bridge',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'GJ-05': {
    code: 'GJ-05',
    displayName: 'Surat RTO',
    locality: 'Pal, Adajan, Surat',
    address: 'Near Pal Lake, Opp. BAPS Swaminarayan Mandir, Pal, Surat, Gujarat 395009',
    timings: '10:30 AM to 6:10 PM',
    workingDays: 'Mon to Fri (2nd & 4th Sat Closed)',
    pincodes: ['395001', '395007', '395009', '395017'],
    coords: [72.7782, 21.1869],
    coordStatus: 'verified',
    mapsQuery: 'RTO Surat GJ-05 Pal',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'RJ-14': {
    code: 'RJ-14',
    displayName: 'Jaipur RTO (Jhalana Doongri)',
    locality: 'Jhalana Doongri, Jaipur',
    address: 'Jhalana Institutional Area, Doongri, Jaipur, Rajasthan 302004',
    timings: '9:30 AM to 6:00 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['302001', '302004', '302015', '302017', '302020'],
    coords: [75.8185, 26.8665],
    coordStatus: 'verified',
    mapsQuery: 'Jaipur RTO Jhalana Doongri RJ-14',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'UP-16': {
    code: 'UP-16',
    displayName: 'Noida (Gautam Buddh Nagar) ARTO',
    locality: 'Sector 33, Noida',
    address: 'A-1, Sector 33, Near Prakash Hospital, Noida, Uttar Pradesh 201301',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd Sat Closed)',
    pincodes: ['201301', '201303', '201304', '201307', '201309', '201310'],
    coords: [77.3507, 28.5902],
    coordStatus: 'verified',
    mapsQuery: 'ARTO Office Sector 33 Noida UP-16',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'UP-32': {
    code: 'UP-32',
    displayName: 'Lucknow RTO (Transport Nagar)',
    locality: 'Transport Nagar, Lucknow',
    address: 'Kanpur Road, Transport Nagar, Lucknow, Uttar Pradesh 226012',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd Sat Closed)',
    pincodes: ['226001', '226005', '226010', '226012', '226016'],
    coords: [80.8926, 26.7745],
    coordStatus: 'verified',
    mapsQuery: 'Lucknow RTO Transport Nagar UP-32',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'WB-01': {
    code: 'WB-01',
    displayName: 'PVD Kolkata (Beltala) RTO',
    locality: 'Beltala, South Kolkata',
    address: '38, Beltala Road, Bhowanipore, Kolkata, West Bengal 700020',
    timings: '10:00 AM to 5:30 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['700019', '700020', '700025', '700026', '700029'],
    coords: [88.3526, 22.5335],
    coordStatus: 'verified',
    mapsQuery: 'Public Vehicles Department Beltala Kolkata WB-01',
    sourceNote: 'Verified VAHAN admin ID WB-01',
    lastVerified: '2026-12',
  },
  'WB-05': {
    code: 'WB-05',
    displayName: 'Kolkata Kasba ARTO',
    locality: 'Kasba, Kolkata',
    address: '107, Rajdanga Main Road, Kasba, Kolkata, West Bengal 700107',
    timings: '10:00 AM to 5:30 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['700042', '700078', '700099', '700107'],
    coords: [88.3935, 22.5152],
    coordStatus: 'verified',
    mapsQuery: 'Kasba ARTO WB-05 Kolkata',
    sourceNote: 'Verified VAHAN admin ID WB-05',
    lastVerified: '2026-12',
  },
  'HR-26': {
    code: 'HR-26',
    displayName: 'Gurugram North SDM / RTO',
    locality: 'Mini Secretariat, Gurugram',
    address: 'Mini Secretariat, Rajiv Chowk, Gurugram, Haryana 122001',
    timings: '9:00 AM to 5:00 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['122001', '122002', '122003', '122009', '122018'],
    coords: [77.0266, 28.4595],
    coordStatus: 'verified',
    mapsQuery: 'Mini Secretariat RTO Gurugram HR-26',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'KL-01': {
    code: 'KL-01',
    displayName: 'Thiruvananthapuram RTO',
    locality: 'East Fort, Thiruvananthapuram',
    address: 'Transport Bhavan, East Fort, Attakulangara, Thiruvananthapuram, Kerala 695023',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd Sat Closed)',
    pincodes: ['695001', '695004', '695014', '695023', '695033'],
    coords: [76.9472, 8.4812],
    coordStatus: 'verified',
    mapsQuery: 'RTO Thiruvananthapuram KL-01 East Fort',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'KL-07': {
    code: 'KL-07',
    displayName: 'Ernakulam (Kakkanad) RTO',
    locality: 'Kakkanad, Kochi',
    address: 'Civil Station, Kakkanad, Kochi, Kerala 682030',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd Sat Closed)',
    pincodes: ['682011', '682016', '682021', '682024', '682030'],
    coords: [76.3422, 10.0159],
    coordStatus: 'verified',
    mapsQuery: 'Ernakulam RTO Kakkanad KL-07 Kochi',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'CH-01': {
    code: 'CH-01',
    displayName: 'Chandigarh RLA (Sector 17)',
    locality: 'Sector 17, Chandigarh',
    address: 'Near Estate Office, Sector 17-B, Chandigarh 160017',
    timings: '9:30 AM to 5:00 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['160001', '160009', '160017', '160022', '160036'],
    coords: [76.7794, 30.7416],
    coordStatus: 'verified',
    mapsQuery: 'RLA Sector 17 Chandigarh CH-01',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'GA-07': {
    code: 'GA-07',
    displayName: 'Panaji (Tiswadi) RTO',
    locality: 'Panaji, Goa',
    address: 'Junta House, 2nd Lift, 1st Floor, Panaji, Goa 403001',
    timings: '9:30 AM to 5:45 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['403001', '403002', '403110', '403202'],
    coords: [73.8278, 15.4989],
    coordStatus: 'verified',
    mapsQuery: 'Panaji RTO GA-07 Goa',
    sourceNote: 'Verified VAHAN admin ID GA-07',
    lastVerified: '2026-12',
  },
  'MP-09': {
    code: 'MP-09',
    displayName: 'Indore RTO',
    locality: 'Nayta Mundla, Indore',
    address: 'Near Nayta Mundla, Bypass Road, Indore, Madhya Pradesh 452020',
    timings: '10:00 AM to 5:30 PM',
    workingDays: 'Mon to Fri (2nd & 3rd Sat Closed)',
    pincodes: ['452001', '452009', '452010', '452016', '452020'],
    coords: [75.9102, 22.6815],
    coordStatus: 'verified',
    mapsQuery: 'Indore RTO Office MP-09 Nayta Mundla',
    sourceNote: 'Curated from public office listings',
    lastVerified: '2026-12',
  },
  'OD-02': {
    code: 'OD-02',
    aliases: ['OR-02'],
    displayName: 'Bhubaneswar-I RTO',
    locality: 'Acharya Vihar, Bhubaneswar',
    address: 'Plot No. 2, Near Acharya Vihar, Bhubaneswar, Odisha 751013',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd Sat Closed)',
    pincodes: ['751001', '751007', '751013', '751015', '751022'],
    coords: [85.8338, 20.2961],
    coordStatus: 'verified',
    mapsQuery: 'RTO Bhubaneswar 1 OD-02 Odisha',
    sourceNote: 'Verified VAHAN code OR-02 displayed under OD-02',
    lastVerified: '2026-12',
  },
  'AP-16': {
    code: 'AP-16',
    displayName: 'Vijayawada RTA Office',
    locality: 'Vijayawada, Andhra Pradesh',
    address: 'RTA Office, Auto Nagar, Vijayawada, Andhra Pradesh 520007',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd Sat Closed)',
    pincodes: ['520001', '520007', '520008', '520010'],
    coords: [80.6881, 16.4945],
    coordStatus: 'approximate',
    mapsQuery: 'RTA Office Vijayawada AP-16 Andhra Pradesh',
    sourceNote: 'Replaces unmapped statewide AP-39 prefix with verified VAHAN Vijayawada office',
    lastVerified: '2026-12',
  },
  'BR-01': {
    code: 'BR-01',
    displayName: 'Patna DTO Office',
    locality: 'Biscomaun Bhawan, Patna',
    address: 'Gandhi Maidan West, Patna, Bihar 800001',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['800001', '800003', '800013'],
    coords: [85.1376, 25.6152],
    coordStatus: 'approximate',
    mapsQuery: 'Patna DTO Office BR-01 Bihar',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'AS-01': {
    code: 'AS-01',
    displayName: 'Kamrup Metro (Guwahati) DTO',
    locality: 'Betkuchi, Guwahati',
    address: 'Betkuchi, NH-37, Guwahati, Assam 781034',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat (2nd & 4th Sat Closed)',
    pincodes: ['781001', '781005', '781034'],
    coords: [91.7443, 26.1158],
    coordStatus: 'approximate',
    mapsQuery: 'DTO Kamrup Metro Betkuchi Guwahati AS-01',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'JK-01': {
    code: 'JK-01',
    displayName: 'Srinagar RTO Office',
    locality: 'Batamaloo, Srinagar',
    address: 'SDA Colony, Batamaloo, Srinagar, Jammu and Kashmir 190009',
    timings: '10:00 AM to 4:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['190001', '190009', '190010'],
    coords: [74.7918, 34.0725],
    coordStatus: 'approximate',
    mapsQuery: 'RTO Srinagar JK-01 Batamaloo',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'LA-01': {
    code: 'LA-01',
    displayName: 'Leh ARTO Office',
    locality: 'Leh, Ladakh',
    address: 'ARTO Office, Leh, Ladakh 194101',
    timings: '10:00 AM to 4:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['194101'],
    coords: [77.5771, 34.1526],
    coordStatus: 'approximate',
    mapsQuery: 'ARTO Office Leh LA-01 Ladakh',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'UK-07': {
    code: 'UK-07',
    displayName: 'Dehradun RTO Office',
    locality: 'Rajpur Road, Dehradun',
    address: 'Near Astley Hall / Sudhowala, Dehradun, Uttarakhand 248001',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['248001', '248007'],
    coords: [78.0322, 30.3165],
    coordStatus: 'approximate',
    mapsQuery: 'RTO Dehradun UK-07 Uttarakhand',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'JH-01': {
    code: 'JH-01',
    displayName: 'Ranchi DTO Office',
    locality: 'Kutchery Road, Ranchi',
    address: 'Collectorate Building, Kutchery, Ranchi, Jharkhand 834001',
    timings: '10:00 AM to 5:00 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['834001', '834002'],
    coords: [85.324, 23.368],
    coordStatus: 'approximate',
    mapsQuery: 'DTO Ranchi JH-01 Jharkhand',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'CG-04': {
    code: 'CG-04',
    displayName: 'Raipur RTO Office',
    locality: 'Rawabhata, Raipur',
    address: 'Transport Nagar, Rawabhata, Raipur, Chhattisgarh 492003',
    timings: '10:30 AM to 5:30 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['492001', '492003'],
    coords: [81.6296, 21.2514],
    coordStatus: 'approximate',
    mapsQuery: 'RTO Raipur CG-04 Rawabhata',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'PY-01': {
    code: 'PY-01',
    displayName: 'Puducherry Transport Office',
    locality: 'Mudaliarpet, Puducherry',
    address: '100 Feet Road, Mudaliarpet, Puducherry 605004',
    timings: '9:30 AM to 5:45 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['605001', '605004'],
    coords: [79.8083, 11.9234],
    coordStatus: 'approximate',
    mapsQuery: 'Transport Department Puducherry PY-01',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'AN-01': {
    code: 'AN-01',
    displayName: 'Sri Vijaya Puram (Port Blair) Transport Office',
    locality: 'Port Blair, South Andaman',
    address: 'Aberdeen Bazaar, Sri Vijaya Puram, Andaman & Nicobar Islands 744101',
    timings: '9:00 AM to 5:00 PM',
    workingDays: 'Mon to Fri',
    pincodes: ['744101'],
    coords: [92.735, 11.6683],
    coordStatus: 'approximate',
    mapsQuery: 'Transport Office Port Blair AN-01',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
  'SK-01': {
    code: 'SK-01',
    displayName: 'Gangtok RTO Office',
    locality: 'Tadong, Gangtok',
    address: 'Motor Vehicles Division, Gangtok, Sikkim 737102',
    timings: '10:00 AM to 4:30 PM',
    workingDays: 'Mon to Sat',
    pincodes: ['737101', '737102'],
    coords: [88.6065, 27.322],
    coordStatus: 'approximate',
    mapsQuery: 'RTO Gangtok SK-01 Sikkim',
    sourceNote: 'Curated capital office metadata',
    lastVerified: '2026-12',
  },
};
