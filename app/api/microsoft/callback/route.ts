import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getAdminSession } from "@/lib/admin-session";
import { sql } from "@/lib/db";
import { encryptToken } from "@/lib/mailbox-security";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");
  const cookies = request.headers.get("cookie")?.split(";").map((part) => part.trim()) || [];
  const cookieState = cookies.find((part) => part.startsWith("mail_oauth_state="))?.slice("mail_oauth_state=".length);
  const codeVerifier = cookies.find((part) => part.startsWith("mail_oauth_verifier="))?.slice("mail_oauth_verifier=".length);

  const fail = (message: string) => {
    const response = NextResponse.redirect(new URL(`/dashboard?microsoft_error=${encodeURIComponent(message)}`, request.url));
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
  if (oauthError) return fail("Login Microsoft dibatalkan atau ditolak. Coba hubungkan ulang.");
  if (!code || !state || !cookieState || !codeVerifier || state !== cookieState) return fail("Validasi OAuth Microsoft gagal. Coba hubungkan ulang.");

  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  const tenant = process.env.MICROSOFT_TENANT_ID || "common";
  const redirectUri = process.env.MICROSOFT_REDIRECT_URI || new URL("/api/microsoft/callback", request.url).toString();
  if (!clientId || !clientSecret) return fail("Konfigurasi Microsoft belum lengkap.");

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
    });
    const token = await tokenResponse.json();
    if (!tokenResponse.ok || !token.refresh_token || !token.access_token) {
      return fail("Microsoft tidak memberikan token akses. Pastikan izin Mail.Read dan offline_access aktif.");
    }

    const meResponse = await fetch("https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName", {
      headers: { authorization: `Bearer ${token.access_token}` },
      cache: "no-store",
    });
    const me = await meResponse.json();
    const email = me.mail || me.userPrincipalName;
    if (!meResponse.ok || !email) return fail("Profil mailbox Microsoft tidak dapat dibaca.");

    const { data } = await auth.getSession();
    if (!data?.user?.id) return fail("Sesi admin tidak ditemukan.");

    const normalizedEmail = email.toLowerCase();
    const encryptedRefreshToken = encryptToken(token.refresh_token);
    const existing = await sql`UPDATE public.shared_mailbox
      SET email = ${normalizedEmail},
          display_name = ${me.displayName || email},
          encrypted_refresh_token = ${encryptedRefreshToken},
          connection_status = 'connected',
          updated_at = now()
      WHERE admin_user_id = ${data.user.id} AND lower(email) = ${normalizedEmail}
      RETURNING id`;
    if (!existing.length) {
      await sql`INSERT INTO public.shared_mailbox (id, admin_user_id, email, display_name, encrypted_refresh_token, is_shared)
        VALUES (${randomUUID()}, ${data.user.id}, ${normalizedEmail}, ${me.displayName || email}, ${encryptedRefreshToken}, false)
        ON CONFLICT (admin_user_id, email) DO UPDATE SET
          display_name = EXCLUDED.display_name,
          encrypted_refresh_token = EXCLUDED.encrypted_refresh_token,
          connection_status = 'connected',
          updated_at = now()`;
    }

    const response = NextResponse.redirect(new URL("/dashboard?microsoft=connected", request.url));
    response.cookies.delete("mail_oauth_state");
    response.cookies.delete("mail_oauth_verifier");
    return response;
  } catch {
    return fail("Koneksi Microsoft gagal diproses. Coba hubungkan ulang.");
  }
}
