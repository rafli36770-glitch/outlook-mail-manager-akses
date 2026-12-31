import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getAdminSession } from "@/lib/admin-session";
import { sql } from "@/lib/db";
import { encryptToken } from "@/lib/mailbox-security";
import { auth } from "@/lib/auth/server";
import { getMicrosoftRedirectUri } from "@/lib/microsoft-oauth";

export const runtime = "nodejs";

function safeMicrosoftCode(value: unknown) {
  return typeof value === "string" && /^[a-zA-Z0-9_.-]{1,80}$/.test(value) ? value : "unknown_error";
}

async function readJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  const cookies = request.headers.get("cookie")?.split(";").map((part) => part.trim()) || [];
  const cookieState = cookies.find((part) => part.startsWith("mail_oauth_state="))?.slice("mail_oauth_state=".length);
  const codeVerifier = cookies.find((part) => part.startsWith("mail_oauth_verifier="))?.slice("mail_oauth_verifier=".length);

  const fail = (message: string) => {
    const response = NextResponse.redirect(new URL(`/dashboard/mailboxes?microsoft_error=${encodeURIComponent(message)}`, request.url));
    response.cookies.delete("mail_oauth_state");
    response.cookies.delete("mail_oauth_verifier");
    return response;
  };

  if (!(await getAdminSession())) {
    const response = NextResponse.redirect(new URL("/auth/sign-in", request.url));
    response.cookies.delete("mail_oauth_state");
    response.cookies.delete("mail_oauth_verifier");
    return response;
  }
  if (oauthError) {
    const errorCode = safeMicrosoftCode(oauthError);
    console.error("[microsoft-oauth] authorization_rejected", { error: errorCode });
    return fail(`Microsoft menolak proses login (${errorCode}). Periksa izin aplikasi dan Redirect URI di Microsoft Entra.`);
  }
  if (!code || !state || !cookieState || !codeVerifier || state !== cookieState) {
    console.error("[microsoft-oauth] state_or_pkce_validation_failed");
    return fail("Validasi keamanan OAuth Microsoft gagal. Mulai koneksi Outlook dari dashboard lagi.");
  }

  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  const tenant = process.env.MICROSOFT_TENANT_ID || "common";
  let redirectUri: string;
  try {
    redirectUri = getMicrosoftRedirectUri(request.url);
  } catch {
    console.error("[microsoft-oauth] invalid_redirect_uri_configuration");
    return fail("Konfigurasi alamat callback Microsoft tidak valid. Periksa MICROSOFT_REDIRECT_URI.");
  }
  if (!clientId || !clientSecret) {
    console.error("[microsoft-oauth] missing_client_configuration", { hasClientId: Boolean(clientId), hasClientSecret: Boolean(clientSecret) });
    return fail("Konfigurasi Microsoft belum lengkap. Periksa Client ID dan Client Secret di Vercel Preview.");
  }

  try {
    const body = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
      scope: "openid profile email offline_access User.Read Mail.Read",
    });
    const tokenResponse = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const token = await readJson(tokenResponse);
    if (!tokenResponse.ok || !token.refresh_token || !token.access_token) {
      const errorCode = safeMicrosoftCode(token.error);
      const codes = Array.isArray(token.error_codes) ? token.error_codes.filter((item: unknown) => Number.isInteger(item)).slice(0, 5) : [];
      console.error("[microsoft-oauth] token_exchange_failed", {
        status: tokenResponse.status,
        error: errorCode,
        errorCodes: codes,
        correlationId: typeof token.correlation_id === "string" ? token.correlation_id : undefined,
      });
      return fail(`Microsoft gagal memberikan token (${errorCode}). Pastikan Client Secret masih aktif, Redirect URI cocok, dan izin Mail.Read serta offline_access tersedia.`);
    }

    const meResponse = await fetch("https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName", {
      headers: { authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const me = await readJson(meResponse);
    const email = me.mail || me.userPrincipalName;
    if (!meResponse.ok || typeof email !== "string" || !email.includes("@")) {
      console.error("[microsoft-oauth] profile_lookup_failed", {
        status: meResponse.status,
        graphCode: safeMicrosoftCode(me.error?.code),
      });
      return fail("Microsoft berhasil memberi token, tetapi profil mailbox tidak dapat dibaca. Periksa izin User.Read.");
    }

    const { data } = await auth.getSession();
    if (!data?.user?.id) {
      console.error("[microsoft-oauth] admin_session_missing_after_consent");
      return fail("Sesi admin tidak ditemukan setelah kembali dari Microsoft. Login ulang lalu hubungkan Outlook.");
    }

    const normalizedEmail = email.toLowerCase();
    const encryptedRefreshToken = encryptToken(token.refresh_token);
    const existing = await sql`UPDATE public.shared_mailbox
      SET email = ${normalizedEmail},
          is_shared = true,
          display_name = ${me.displayName || email},
          encrypted_refresh_token = ${encryptedRefreshToken},
          connection_status = 'connected',
          updated_at = now()
      WHERE admin_user_id = ${data.user.id} AND lower(email) = ${normalizedEmail}
      RETURNING id`;
    if (!existing.length) {
      await sql`INSERT INTO public.shared_mailbox (id, admin_user_id, email, display_name, encrypted_refresh_token, is_shared)
        VALUES (${randomUUID()}, ${data.user.id}, ${normalizedEmail}, ${me.displayName || email}, ${encryptedRefreshToken}, true)
        ON CONFLICT (admin_user_id, email) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          is_shared = true,
          encrypted_refresh_token = EXCLUDED.encrypted_refresh_token,
          connection_status = 'connected',
          updated_at = now()`;
    }

    const response = NextResponse.redirect(new URL("/dashboard/mailboxes?microsoft=connected", request.url));
    response.cookies.delete("mail_oauth_state");
    response.cookies.delete("mail_oauth_verifier");
    return response;
  } catch (error) {
    console.error("[microsoft-oauth] callback_processing_failed", {
      errorType: error instanceof Error ? error.name : "unknown",
    });
    return fail("Koneksi Outlook gagal disimpan. Periksa koneksi database dan kunci enkripsi, lalu coba lagi.");
  }
}
