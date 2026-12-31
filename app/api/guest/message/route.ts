import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { getMailboxAccessToken, stripHtml } from "@/lib/microsoft-mail";
import { enforceGuestRateLimit } from "@/lib/guest-rate-limit";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const limited = await enforceGuestRateLimit(request, 30);
  if (limited) return limited;

  const params = new URL(request.url).searchParams;
  const mailboxId = params.get("mailboxId") || "";
  const messageId = params.get("messageId") || "";
  if (!mailboxId || !messageId || mailboxId.length > 128 || messageId.length > 2048) {
    return NextResponse.json({ error: "Pesan tidak valid." }, { status: 400 });
  }
  const rows = await sql`SELECT id, email, display_name, encrypted_refresh_token FROM public.shared_mailbox WHERE id = ${mailboxId} AND is_shared = true AND connection_status = 'connected' AND encrypted_refresh_token IS NOT NULL LIMIT 1`;
  if (!rows.length) return NextResponse.json({ error: "Pesan tidak tersedia." }, { status: 404 });
  try {
    const mailbox = rows[0] as { id: string; email: string; display_name: string; encrypted_refresh_token: string };
    const accessToken = await getMailboxAccessToken(mailbox);
    const response = await fetch(`https://graph.microsoft.com/v1.0/me/messages/${encodeURIComponent(messageId)}?$select=id,subject,from,toRecipients,ccRecipients,receivedDateTime,body`, { headers: { authorization: `Bearer ${accessToken}` }, cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: "Isi email tidak dapat dibuka." }, { status: 502 });
    const item = await response.json();
    return NextResponse.json({
      id: item.id,
      mailboxEmail: mailbox.email,
      subject: item.subject || "(Tanpa subjek)",
      sender: item.from?.emailAddress?.address || "",
      senderName: item.from?.emailAddress?.name || "",
      to: (item.toRecipients || []).map((x: { emailAddress?: { address?: string } }) => x.emailAddress?.address).filter(Boolean),
      cc: (item.ccRecipients || []).map((x: { emailAddress?: { address?: string } }) => x.emailAddress?.address).filter(Boolean),
      receivedAt: item.receivedDateTime,
      body: item.body?.contentType === "html" ? stripHtml(item.body.content || "") : (item.body?.content || ""),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Sesi mailbox perlu diperbarui oleh admin." }, { status: 503 });
  }
}
