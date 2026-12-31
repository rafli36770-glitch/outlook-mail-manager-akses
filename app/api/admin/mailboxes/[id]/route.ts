import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { sql } from "@/lib/db";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const { id } = await context.params;
  if (!id || id.length > 128) return NextResponse.json({ error: "Mailbox tidak valid." }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  if (typeof body.isShared !== "boolean") return NextResponse.json({ error: "Status akses tidak valid." }, { status: 400 });
  try {
    const rows = await sql`UPDATE public.shared_mailbox SET is_shared = \${body.isShared}, updated_at = now() WHERE id = \${id} AND admin_user_id = \${session.user.id} AND connection_status = 'connected' AND encrypted_refresh_token IS NOT NULL RETURNING id, email, display_name, is_shared, connection_status, created_at`;
    if (!rows.length) return NextResponse.json({ error: "Mailbox belum terhubung atau tidak ditemukan. Hubungkan ulang Outlook terlebih dahulu." }, { status: 409 });
    return NextResponse.json({ mailbox: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui akses mailbox. Coba lagi." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function DELETE(_request: Request, context: Context) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const { id } = await context.params;
  if (!id || id.length > 128) return NextResponse.json({ error: "Mailbox tidak valid." }, { status: 400 });
  try {
    const rows = await sql`DELETE FROM public.shared_mailbox WHERE id = \${id} AND admin_user_id = \${session.user.id} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Mailbox tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal memutuskan mailbox. Coba lagi." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
