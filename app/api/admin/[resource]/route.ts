import { NextResponse } from "next/server";
import { requireAdmin, AdminAuthError } from "@/lib/admin-guard";
import { adminList, adminCreate } from "@/lib/admin-service";
import { SiteDataError } from "@/lib/site-data";

export const dynamic = "force-dynamic";

function fail(e: unknown) {
  if (e instanceof AdminAuthError || e instanceof SiteDataError)
    return NextResponse.json({ error: e.message }, { status: e.status });
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

export async function GET(req: Request, { params }: { params: Promise<{ resource: string }> }) {
  try {
    await requireAdmin(req);
    const { resource } = await params;
    const data = await adminList(resource);
    const headers = resource === "backup"
      ? { "Content-Disposition": "attachment; filename=\"calmwords-backup.json\"" } : undefined;
    return NextResponse.json(data, { headers });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request, { params }: { params: Promise<{ resource: string }> }) {
  try {
    const session = await requireAdmin(req);
    const { resource } = await params;
    const body = await req.json().catch(() => null);
    return NextResponse.json(await adminCreate(resource, body, session.email), { status: 201 });
  } catch (e) { return fail(e); }
}
