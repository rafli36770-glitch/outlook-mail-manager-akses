import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-session";
import { sql } from "@/lib/db";
import { fetchMicrosoft, getMailboxAccessToken } from "@/lib/microsoft-mail";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });

  const params = new URL(request.url).searchParams;
  const query = params.get("q")?.trim() || "";
  const mailboxId = params.get("mailboxId")?.trim() || "";
  if (query.length < 2 || query.length > 160) return NextResponse.json({ error: "Masukkan minimal 2 karakter pencarian." }, { status: 400 });

  let mailboxes;
  try {
    mailboxes = await sql`SELECT id, email, display_name, encrypted_refresh_token FROM public.shared_mailbox WHERE admin_user_id = ${session.user.id} AND connection_status = 'connected' AND encrypted_refresh_token IS NOT NULL AND (${mailboxId} = '' OR id = ${mailboxId}) ORDER BY created_at DESC`;
  } catch {
    return NextResponse.json({ error: "Data mailbox sementara tidak dapat diakses." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  const mailboxOnly = Boolean(mailboxId && mailboxes.length === 1 && query.toLowerCase() === String(mailboxes[0].email).toLowerCase());

  const messages: Array<Record<string, unknown>> = [];
  let failedMailboxes = 0;
  const search = `"${query.replace(/["\\\\]/g, " ").slice(0, 140)}"`;

  for (let index = 0; index < mailboxes.length; index += 5) {
    const batch = mailboxes.slice(index, index + 5);
    await Promise.all(batch.map(async (mailbox) => {
      try {
        const accessToken = await getMailboxAccessToken(mailbox as { id: string; email: string; display_name: string; encrypted_refresh_token: string });
        const url = new URL("https://graph.microsoft.com/v1.0/me/messages");
        if (!mailboxOnly) url.searchParams.set("$search", search);
        url.searchParams.set("$top", "15");
        if (mailboxOnly) url.searchParams.set("$orderby", "receivedDateTime desc");
        url.searchParams.set("$select", "id,subject,from,receivedDateTime,bodyPreview");
        const response = await fetchMicrosoft(url, { headers: { authorization: `Bearer ${accessToken}`, ConsistencyLevel: "eventual" } });
        if (!response.ok) { failedMailboxes += 1; return; }
        const data = await response.json();
        for (const item of data.value || []) messages.push({
          id: item.id, mailboxId: mailbox.id, mailboxEmail: mailbox.email,
          subject: item.subject || "(Tanpa subjek)",
          sender: item.from?.emailAddress?.address || "",
          senderName: item.from?.emailAddress?.name || "",
          receivedAt: item.receivedDateTime, preview: item.bodyPreview || "",
        });
      } catch { failedMailboxes += 1; }
    }));
  }

  messages.sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)));
  return NextResponse.json({ messages: messages.slice(0, 60), failedMailboxes }, { headers: { "Cache-Control": "no-store" } });
}
