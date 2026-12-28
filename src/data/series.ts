// Plate series do not necessarily correspond to VAHAN reporting units.
const wb='https://transport.wb.gov.in/governance-services/vehicle-registration/';
const hp='https://himachal.nic.in/ControlsAsync/ViewFTPFile?qs=KI3gZ53zz1yE7zQVTWhaOzP%2Beb3cLZ68p63GiWXU6hxPv4lhhQJE0Stvwql6uwkP3VAH53czogHOU17S%2F3Oew%2F2KaNIppPfG#page=58';
const kolkata='PVD Kolkata, non-transport series other than two-wheelers. No separate prefix total confirmed.';
export const SERIES:Record<string,{note:string;source?:string}>={
  'WB-02':{note:kolkata,source:wb},
  'WB-06':{note:kolkata,source:wb},
  'HP-01':{note:'Contract carriage series. No unique Shimla office mapping confirmed.',source:hp},
  'AP-39':{note:'Andhra Pradesh series without a unique reporting office.'},
  'GA-01':{note:'Association with the Panaji reporting unit is unconfirmed.'},
};
