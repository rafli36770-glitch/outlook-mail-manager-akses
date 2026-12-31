import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { sql } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  try {
    const rows = await sql`
      SELECT
        (SELECT count(*)::integer FROM public.shared_mailbox m
         WHERE m.admin_user_id = ${session.user.id} AND m.connection_status = 'connected') AS total_count,
        (SELECT count(*)::integer
         FROM public.mailbox_random_draw d
         JOIN public.shared_mailbox m ON m.id = d.mailbox_id
         WHERE d.admin_user_id = ${session.user.id}
           AND m.admin_user_id = ${session.user.id}
           AND m.connection_status = 'connected') AS drawn_count
    `;
    return NextResponse.json({ totalCount: rows[0]?.total_count ?? 0, drawnCount: rows[0]?.drawn_count ?? 0 }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Status randomize belum tersedia. Pastikan migrasi database sudah diterapkan." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });

  let action: unknown;
  try { action = (await request.json()).action; }
  catch { return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 }); }
  if (action !== "draw" && action !== "reset") return NextResponse.json({ error: "Aksi tidak valid." }, { status: 400 });

  try {
    if (action === "reset") {
      await sql`DELETE FROM public.mailbox_random_draw WHERE admin_user_id = ${session.user.id}`;
      const rows = await sql`
        SELECT count(*)::integer AS total_count FROM public.shared_mailbox
        WHERE admin_user_id = ${session.user.id} AND connection_status = 'connected'
      `;
      return NextResponse.json({ reset: true, drawnCount: 0, totalCount: rows[0]?.total_count ?? 0 }, { headers: { "Cache-Control": "no-store" } });
    }

    const rows = await sql`SELECT * FROM public.draw_random_mailbox(${session.user.id})`;
    const result = rows[0];
    if (!result || result.exhausted) {
      return NextResponse.json({ error: "Semua akun Outlook aktif sudah terpilih. Tekan Reset untuk memulai putaran baru.", drawnCount: result?.drawn_count ?? 0, totalCount: result?.total_count ?? 0 }, { status: 409, headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({
      mailbox: { id: result.mailbox_id, email: result.email, display_name: result.display_name },
      drawnCount: result.drawn_count,
      totalCount: result.total_count,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Randomize gagal diproses server. Pastikan migrasi database sudah diterapkan." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
