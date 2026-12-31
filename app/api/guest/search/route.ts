import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { fetchMicrosoft, getMailboxAccessToken, stripHtml } from "@/lib/microsoft-mail";
import { enforceGuestRateLimit } from "@/lib/guest-rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  const limited = await enforceGuestRateLimit(request, 12);
  if (limited) return limited;

  const query = new URL(request.url).searchParams.get("q")?.trim() || "";
  if (query.length < 2 || query.length > 160) return NextResponse.json({ error: "Masukkan minimal 2 karakter pencarian." }, { status: 400 });

  let mailboxes;
  try {
    mailboxes = await sql`SELECT id, email, display_name, encrypted_refresh_token FROM public.shared_mailbox WHERE connection_status = 'connected' AND encrypted_refresh_token IS NOT NULL ORDER BY created_at DESC`;
  } catch {
    return NextResponse.json({ error: "Data mailbox sementara tidak dapat diakses." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }

  const results: Array<Record<string, unknown>> = [];
  let failedMailboxes = 0;
  const search = `"${query.replace(/["\\\\]/g, " ").slice(0, 140)}"`;

  for (let index = 0; index < mailboxes.length; index += 5) {
    const batch = mailboxes.slice(index, index + 5);
    await Promise.all(batch.map(async (mailbox) => {
      try {
        const accessToken = await getMailboxAccessToken(mailbox as { id: string; email: string; display_name: string; encrypted_refresh_token: string });
        const graphUrl = new URL("https://graph.microsoft.com/v1.0/me/messages");
        graphUrl.searchParams.set("$search", search);
        graphUrl.searchParams.set("$top", "15");
        graphUrl.searchParams.set("$select", "id,subject,from,receivedDateTime,bodyPreview,body");
        const response = await fetchMicrosoft(graphUrl, { headers: { authorization: `Bearer ${accessToken}`, ConsistencyLevel: "eventual" } });
        if (!response.ok) { failedMailboxes += 1; return; }
        const data = await response.json();
        for (const item of data.value || []) results.push({
          id: item.id, mailboxId: mailbox.id, mailboxEmail: mailbox.email,
          subject: item.subject || "(Tanpa subjek)",
          sender: item.from?.emailAddress?.address || "",
          senderName: item.from?.emailAddress?.name || "",
          receivedAt: item.receivedDateTime, preview: item.bodyPreview || "",\n          codeText: item.body?.contentType === "html" ? stripHtml(item.body.content || "") : (item.body?.content || item.bodyPreview || ""),
        });
      } catch { failedMailboxes += 1; }
    }));
  }

  results.sort((a, b) => String(b.receivedAt).localeCompare(String(a.receivedAt)));
  return NextResponse.json({ messages: results.slice(0, 60), failedMailboxes }, { headers: { "Cache-Control": "no-store" } });
}
