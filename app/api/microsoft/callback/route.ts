import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getAdminSession } from "@/lib/admin-session";
import { sql } from "@/lib/db";
import { encryptToken } from "@/lib/mailbox-security";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = request.headers.get("cookie")?.split("; ").find((part) => part.startsWith("mail_oauth_state="))?.split("=").slice(1).join("=");
  const fail = (message: string) => NextResponse.redirect(new URL(`/dashboard?microsoft_error=${encodeURIComponent(message)}`, request.url));
  if (!(await getAdminSession())) return NextResponse.redirect(new URL("/auth/sign-in", request.url));
  if (!code || !state || !cookieState || state !== cookieState) return fail("Validasi OAuth Microsoft gagal. Coba hubungkan ulang.");
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET;
  const tenant = process.env.MICROSOFT_TENANT_ID || "common";
  const redirectUri = process.env.MICROSOFT_REDIRECT_URI || new URL("/api/microsoft/callback", request.url).toString();
  if (!clientId || !clientSecret) return fail("Konfigurasi Microsoft belum lengkap.");
  const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, grant_type: "authorization_code", code, redirect_uri: redirectUri, scope: "openid profile email offline_access User.Read Mail.Read" });
  const tokenResponse = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body, cache: "no-store" });
  const token = await tokenResponse.json();
  if (!tokenResponse.ok || !token.refresh_token || !token.access_token) return fail("Microsoft tidak memberikan token akses. Pastikan izin Mail.Read dan offline_access aktif.");
  const meResponse = await fetch("https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName", { headers: { authorization: `Bearer ${token.access_token}` }, cache: "no-store" });
  const me = await meResponse.json();
  const email = me.mail || me.userPrincipalName;
  if (!meResponse.ok || !email) return fail("Profil mailbox Microsoft tidak dapat dibaca.");
  const { data } = await (await import("@/lib/auth/server")).auth.getSession();
  if (!data?.user?.id) return fail("Sesi admin tidak ditemukan.");
  await sql`INSERT INTO public.shared_mailbox (id, admin_user_id, email, display_name, encrypted_refresh_token, is_shared) VALUES (${randomUUID()}, ${data.user.id}, ${email.toLowerCase()}, ${me.displayName || email}, ${encryptToken(token.refresh_token)}, false) ON CONFLICT (admin_user_id, email) DO UPDATE SET display_name = EXCLUDED.display_name, encrypted_refresh_token = EXCLUDED.encrypted_refresh_token, updated_at = now()`;
  const response = NextResponse.redirect(new URL("/dashboard?microsoft=connected", request.url));
  response.cookies.delete("mail_oauth_state");
  return response;
}
