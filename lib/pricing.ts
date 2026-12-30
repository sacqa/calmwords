import { plans } from "./data"; import { regionConfig, type Region } from "./regions";
export function formatPrice(region: Region, amount: number) {
  return new Intl.NumberFormat(regionConfig[region].locale, { style:"currency", currency: regionConfig[region].currency, maximumFractionDigits:0 }).format(amount);
}
export function getPlan(id: string) { return plans.find(p=>p.id===id); }
export function planPrice(region: Region, id: string) { const p=getPlan(id); return p ? p.price[region] : undefined; }
export function isEntitled(sub: { status: string; currentPeriodEnd: string } | null, now = new Date()) {
  return !!sub && ["active","trialing"].includes(sub.status) && new Date(sub.currentPeriodEnd) > now;
}
