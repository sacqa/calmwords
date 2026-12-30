import { NextResponse } from "next/server"; import { messageSchema } from "@/lib/validation";
import { demoStore, demoReply, type DemoMessage } from "@/lib/store"; import { sendEmail } from "@/lib/email";
export function GET(req: Request){
  const id = new URL(req.url).searchParams.get("conversationId") || "demo";
  return NextResponse.json({ messages: demoStore.messages.filter(m=>m.conversationId===id), demo:true });
}
export async function POST(req: Request){
  const parsed = messageSchema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return NextResponse.json({ error:"Message must be 1–8000 characters." }, { status:400 });
  const now = new Date().toISOString();
  const message: DemoMessage = { id:`m-${Date.now()}`, conversationId:parsed.data.conversationId,
    author:"customer", body:parsed.data.body, createdAt:now, read:true };
  demoStore.messages.push(message);
  // Demo adapter reply, clearly labelled. Production: insert via Supabase with participant-only RLS;
  // the real counselor replies in working hours and a generic email (no content) notifies the customer.
  const reply: DemoMessage = { id:`r-${Date.now()}`, conversationId:parsed.data.conversationId,
    author:"counselor", body:demoReply(), createdAt:new Date(Date.now()+1000).toISOString(), read:false };
  demoStore.messages.push(reply);
  void sendEmail("demo@example.com","newMessage").catch(()=>{});
  return NextResponse.json({ message, reply, demo:true }, { status:201 });
}
