import { NextResponse } from "next/server";
import { z } from "zod";
import { findOrderById, patchOrder } from "@/lib/site-data";
import { sessionFromRequest } from "@/lib/customer-session";

export const dynamic = "force-dynamic";

const schema = z.object({ proofNote: z.string().trim().min(1).max(1000) });

/** Customer adds a transfer proof note/reference to their own order. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await sessionFromRequest(req);
  if (!session) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please write your transfer reference or note." }, { status: 400 });
  const { id } = await params;
  const order = await findOrderById(id);
  if (!order || (order.customerEmail || "").toLowerCase() !== session.email.toLowerCase()) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  const updated = await patchOrder(id, { proofNote: parsed.data.proofNote });
  return NextResponse.json({ ok: true, proofNote: updated.proofNote });
}
