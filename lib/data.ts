import type { Region } from "./regions";
export interface Plan { id: string; name: string; days: number; replyRhythm: string; features: string[]; price: Record<Region, number>; }
export const plans: Plan[] = [
  { id: "starter", name: "Starter", days: 7, replyRhythm: "Replies on your counselor's working days", price: { us: 39, uk: 29 },
    features: ["7 days of private messaging", "One matched counselor", "Write any time, day or night", "Pause or cancel any time"] },
  { id: "standard", name: "Standard", days: 30, replyRhythm: "Thoughtful replies each working day", price: { us: 129, uk: 99 },
    features: ["A full month of private messaging", "One matched counselor, change any time", "Weekly reflection summary you own", "Pause or cancel any time"] },
  { id: "premium", name: "Premium", days: 30, replyRhythm: "Priority reply window on working days", price: { us: 199, uk: 159 },
    features: ["Everything in Standard", "Priority position in the reply queue", "Optional scheduled live text session*", "Pause or cancel any time"] }
];
export interface Counselor {
  slug: string; name: string; region: Region; title: string; credentials: string;
  specialties: string[]; languages: string[]; jurisdictions: string[]; replyWindow: string;
  workingDays: string; approach: string; gender: "female" | "male" | "nonbinary";
  capacity: number; activeClients: number; credentialExpires: string; verifiedOn: string;
}
/**
 * Real, credential-verified counselors only. This list stays empty until
 * verified counselors are onboarded into the database (counselors table,
 * approved = true); the site then shows an honest waitlist state instead of
 * invented profiles. Never add a person here who has not been verified.
 */
export const counselors: Counselor[] = [];
export const concerns = ["Anxiety","Stress","Relationship difficulties","Workplace stress","Loneliness","Low self-esteem","Grief and loss","Life transitions","Burnout","Social anxiety"];
export const faqs = [
  { q:"Is this live chat?", a:"No. CalmWords is asynchronous: you can write any time during an active plan, and your counselor replies thoughtfully within their published working hours. It is not instant messaging and not a 24/7 human service." },
  { q:"Who can use CalmWords?", a:"Adults aged 18 and above, in locations where a matched counselor is eligible to work with them. Eligibility is checked before you pay; if no eligible counselor is available, you can join a waitlist and you will not be charged." },
  { q:"Can I change my counselor?", a:"Yes. You can request a change from your dashboard at any time, without having to justify it." },
  { q:"Is it confidential?", a:"Your messages are private between you and your counselor, with the usual legal and safety limits explained on our Confidentiality page. Message content is never included in email notifications or analytics." },
  { q:"What if I am in crisis?", a:"CalmWords is not an emergency service and messages are not continuously monitored. Use the crisis resources for your country, shown in the footer and on the Crisis Support page." },
  { q:"Can I cancel?", a:"Yes, any time from billing settings. Cancelling stops future renewals; your access continues to the end of the paid period unless a refund applies under the Refund Policy." }
];
export interface Article { slug:string; title:string; region:Region|"both"; status:"draft"; author:string; clinicalReviewer:string; summary:string; outline:string[]; }
const titles = [
 "What Is Text Therapy and How Does It Work?","Text Therapy vs Video Therapy","Can You Talk to a Therapist Through Text?",
 "How Much Does Text Therapy Cost in the USA?","How Much Does Online Counselling Cost in the UK?",
 "What to Expect From Your First Text Counseling Session","Online Counseling Without Video Calls","Is Text Counseling Confidential?",
 "How to Choose an Online Counselor","Understanding Asynchronous Therapy","Text Counseling for Social Anxiety",
 "Online Support for Workplace Stress","Writing About Your Feelings in Counseling","Questions to Ask Before Starting Online Therapy",
 "How to Check a Counselor's Qualifications"];
export const articles: Article[] = titles.map((title,i)=>({
  slug: title.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,""),
  title, region: i===3?"us":i===4?"uk":"both", status:"draft",
  author:"CalmWords editorial team (draft)", clinicalReviewer:"Pending qualified clinical review",
  summary:"Draft outline only. This article must be written, referenced from real sources, and clinically reviewed before publication. No statistics or medical claims are made here.",
  outline:["Who this helps and who it may not suit","How it works in practice, step by step","Costs, eligibility and questions to ask","Safety limits and when to seek urgent help","References to be added from verified sources"]
}));
