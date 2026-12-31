import { decryptToken } from "@/lib/mailbox-security";
import { sql } from "@/lib/db";

type Mailbox = { id: string; email: string; display_name: string; encrypted_refresh_token: string };

export async function getMailboxAccessToken(mailbox: Mailbox) {
  const tenant = process.env.MICROSOFT_TENANT_ID || "common";
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Integrasi Microsoft belum dikonfigurasi.");
  const refreshToken = decryptToken(mailbox.encrypted_refresh_token);
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    scope: "openid profile email offline_access User.Read Mail.Read",
  });
  const response = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error("Sesi Outlook kedaluwarsa. Admin perlu menghubungkan ulang mailbox.");
  if (data.refresh_token) {
    const { encryptToken } = await import("@/lib/mailbox-security");
    await sql`UPDATE public.shared_mailbox SET encrypted_refresh_token = ${encryptToken(data.refresh_token)}, updated_at = now() WHERE id = ${mailbox.id}`;
  }
  return data.access_token as string;
}

export function stripHtml(value: string) {
  return value
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n/g, "\n\n")
    .trim();
}
