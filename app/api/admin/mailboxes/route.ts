import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { sql } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  try {
    const rows = await sql`SELECT id, email, display_name, is_shared, connection_status, created_at FROM public.shared_mailbox WHERE admin_user_id = \${session.user.id} ORDER BY created_at DESC`;
    return NextResponse.json({ mailboxes: rows }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Data mailbox sementara tidak dapat diakses." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
