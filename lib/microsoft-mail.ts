import { decryptToken, encryptToken } from "@/lib/mailbox-security";
import { sql } from "@/lib/db";

type Mailbox = { id: string; email: string; display_name: string; encrypted_refresh_token: string };

export async function fetchMicrosoft(url: string | URL, init: RequestInit = {}, timeoutMs = 12000) {
  return fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
  });
}

async function readJson(response: Response): Promise<Record<string, any>> {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export async function getMailboxAccessToken(mailbox: Mailbox) {
  const tenant = process.env.MICROSOFT_TENANT_ID || "common";
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Integrasi Microsoft belum dikonfigurasi.");

  const previousEncryptedToken = mailbox.encrypted_refresh_token;
  const refreshToken = decryptToken(previousEncryptedToken);
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    scope: "openid profile email offline_access User.Read Mail.Read",
  });

  let response: Response;
  try {
    response = await fetchMicrosoft(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error("Microsoft terlalu lama merespons saat memperbarui sesi Outlook.");
    }
    throw new Error("Tidak dapat menghubungi layanan autentikasi Microsoft.");
  }

  const data = await readJson(response);
  if (!response.ok || typeof data.access_token !== "string") {
    const errorCode = typeof data.error === "string" && /^[a-zA-Z0-9_.-]{1,80}$/.test(data.error) ? data.error : "token_refresh_failed";
    console.error("[microsoft-mail] refresh_failed", {
      status: response.status,
      error: errorCode,
      errorCodes: Array.isArray(data.error_codes) ? data.error_codes.filter((item: unknown) => Number.isInteger(item)).slice(0, 5) : [],
    });
    throw new Error("Sesi Outlook kedaluwarsa atau izinnya berubah. Admin perlu menghubungkan ulang mailbox.");
  }

  if (typeof data.refresh_token === "string" && data.refresh_token.length > 0) {
    const encryptedNextToken = encryptToken(data.refresh_token);
    // Conditional update prevents a slower concurrent refresh from overwriting a newer token.
    await sql`UPDATE public.shared_mailbox
      SET encrypted_refresh_token = ${encryptedNextToken}, updated_at = now()
      WHERE id = ${mailbox.id} AND encrypted_refresh_token = ${previousEncryptedToken}`;
  }

  return data.access_token as string;
}

export function stripHtml(value: string) {
  return value
    .replace(/<\\/(p|div|li|tr|h[1-6])>/gi, "\\n")
    .replace(/<br\\s*\\/?>/gi, "\\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \\t]+/g, " ")
    .replace(/\\n\\s*\\n\\s*\\n/g, "\\n\\n")
    .trim();
}
