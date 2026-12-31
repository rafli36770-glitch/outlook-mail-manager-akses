import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { sql } from "@/lib/db";
import { getMailboxAccessToken } from "@/lib/microsoft-mail";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  const query = new URL(request.url).searchParams.get("q")?.trim() || "";
  if (query.length < 2 || query.length > 160) return NextResponse.json({ error: "Masukkan minimal 2 karakter pencarian." }, { status: 400 });
  const mailboxes = await sql`SELECT id, email, display_name, encrypted_refresh_token FROM public.shared_mailbox WHERE admin_user_id = ${session.user.id} ORDER BY created_at DESC LIMIT 20`;
  const messages: Array<Record<string, unknown>> = [];
  for (const mailbox of mailboxes) {
    try {
      const accessToken = await getMailboxAccessToken(mailbox as { id: string; email: string; display_name: string; encrypted_refresh_token: string });
      const search = `"${query.replace(/["\\]/g, " ").slice(0, 140)}"`;
      const url = new URL("https://graph.microsoft.com/v1.0/me/messages");
      url.searchParams.set("$search", search);
      url.searchParams.set("$top", "15");
      url.searchParams.set("$select", "id,subject,from,receivedDateTime,bodyPreview");
      const response = await fetch(url, { headers: { authorization: `Bearer ${accessToken}`, ConsistencyLevel: "eventual" }, cache: "no-store" });
      if (!response.ok) continue;
      const data = await response.json();
      for (const item of data.value || []) messages.push({ id: item.id, mailboxId: mailbox.id, mailboxEmail: mailbox.email, subject: item.subject || "(Tanpa subjek)", sender: item.from?.emailAddress?.address || "", senderName: item.from?.emailAddress?.name || "", receivedAt: item.receivedDateTime, preview: item.bodyPreview || "" });
    } catch { /* Continue searching other admin mailboxes. */ }
  }
  messages.sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)));
  return NextResponse.json({ messages: messages.slice(0, 60) });
}
