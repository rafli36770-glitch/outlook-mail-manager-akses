import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { getAdminSession } from "@/lib/admin-session";
import { getMicrosoftRedirectUri } from "@/lib/microsoft-oauth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!(await getAdminSession())) return NextResponse.redirect(new URL("/auth/sign-in", request.url));
  const clientId = process.env.MICROSOFT_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "MICROSOFT_CLIENT_ID belum diatur di Vercel." }, { status: 503 });

  let redirectUri: string;
  try {
    redirectUri = getMicrosoftRedirectUri(request.url);
  } catch {
    console.error("[microsoft-oauth] invalid_redirect_uri_configuration");
    return NextResponse.json({ error: "Konfigurasi alamat callback Microsoft tidak valid. Periksa MICROSOFT_REDIRECT_URI." }, { status: 503 });
  }

  const tenant = process.env.MICROSOFT_TENANT_ID || "common";
  const state = randomBytes(24).toString("hex");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");

  const url = new URL(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/authorize`);
  url.search = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    response_mode: "query",
    scope: "openid profile email offline_access User.Read Mail.Read",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();

  const response = NextResponse.redirect(url);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600,
  };
  response.cookies.set("mail_oauth_state", state, cookieOptions);
  response.cookies.set("mail_oauth_verifier", verifier, cookieOptions);
  return response;
}
