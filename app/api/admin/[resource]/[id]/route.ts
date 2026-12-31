import { NextResponse } from "next/server";
import { requireAdmin, AdminAuthError } from "@/lib/admin-guard";
import { adminUpdate, adminDelete } from "@/lib/admin-service";
import { SiteDataError } from "@/lib/site-data";

export const dynamic = "force-dynamic";

function fail(e: unknown) {
  if (e instanceof AdminAuthError || e instanceof SiteDataError)
    return NextResponse.json({ error: e.message }, { status: e.status });
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ resource: string; id: string }> }) {
  try {
    const session = await requireAdmin(req);
    const { resource, id } = await params;
    const body = await req.json().catch(() => null);
    return NextResponse.json(await adminUpdate(resource, id, body, session.email));
  } catch (e) { return fail(e); }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ resource: string; id: string }> }) {
  try {
    const session = await requireAdmin(req);
    const { resource, id } = await params;
    return NextResponse.json(await adminDelete(resource, id, session.email));
  } catch (e) { return fail(e); }
}
