// V3 pricing in GBP pence. Legacy billing-config remains unchanged.
export const BILLING_VERSION = 'v3' as const;
export const PAID_MODULE_KEYS = ['clientsProjects','clientsBookings','agencies','finance','social','email','store'] as const;
export type PaidModuleKey = typeof PAID_MODULE_KEYS[number];
export const MAIN_MODULE_KEYS = ['core', ...PAID_MODULE_KEYS] as const;
export type ModuleKey = typeof MAIN_MODULE_KEYS[number];
export const MODULE_PRICE = 2000;
export const COMPLETE_PRICE = 12000;
export const COMPLETE_THRESHOLD = 6;
export const MODULE_LABELS: Record<ModuleKey,string> = {
 core:'Core', clientsProjects:'Clients & Projects', clientsBookings:'Clients & Bookings', agencies:'ORBI Agencies', finance:'Finance', social:'Social Studio', email:'Email Marketing', store:'Store'
};
export function quoteModules(input: readonly string[]) {
 const unique = [...new Set(input)];
 if (unique.some(key => !(MAIN_MODULE_KEYS as readonly string[]).includes(key))) throw new Error('Unknown module');
 const paid = PAID_MODULE_KEYS.filter(key => unique.includes(key));
 const complete = paid.length >= COMPLETE_THRESHOLD;
 return { complete, amount: complete ? COMPLETE_PRICE : paid.length * MODULE_PRICE, modules: ['core', ...(complete ? PAID_MODULE_KEYS : paid)] as ModuleKey[] };
}
export const AGENCY_CAPACITY = {5:0,10:1500,20:4000,50:10500} as const;
export const AGENCY_INCLUDED_STAFF = 1;
export const AGENCY_EXTRA_STAFF_PRICE = 500;
export const AI_PRICES = {none:0,starter:1900,plus:3900,pro:6900} as const;
export function stripeLookupKey(key: PaidModuleKey | 'complete' | 'agency10' | 'agency20' | 'agency50' | 'agencyStaff' | 'aiStarter' | 'aiPlus' | 'aiPro') { return `tots_v3_${key}_monthly`; }
