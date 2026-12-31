import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAdmin, msal } from "@/lib/server";
export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const redirectUri = process.env.MICROSOFT_REDIRECT_URI || new URL("/api/microsoft/callback", request.url).toString();
  const state = crypto.randomBytes(24).toString("hex");
  const url = await msal().getAuthCodeUrl({ scopes: ["openid", "profile", "offline_access", "User.Read", "Mail.Read"], redirectUri, state, prompt: "select_account" });
  const response = NextResponse.redirect(url);
  response.cookies.set("mail_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  return response;
}
