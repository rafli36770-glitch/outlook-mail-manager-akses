import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { getAdminSession } from "@/lib/admin-session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!(await getAdminSession())) return NextResponse.redirect(new URL("/auth/sign-in", request.url));
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "MICROSOFT_CLIENT_ID belum diatur di Vercel." }, { status: 503 });
  const tenant = process.env.MICROSOFT_TENANT_ID || "common";
  const redirectUri = process.env.MICROSOFT_REDIRECT_URI || new URL("/api/microsoft/callback", request.url).toString();
  const state = randomBytes(24).toString("hex");
  const url = new URL(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`);
  url.search = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    response_mode: "query",
    scope: "openid profile email offline_access User.Read Mail.Read",
    state,
    prompt: "select_account",
  }).toString();
  const response = NextResponse.redirect(url);
  response.cookies.set("mail_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  return response;
}
