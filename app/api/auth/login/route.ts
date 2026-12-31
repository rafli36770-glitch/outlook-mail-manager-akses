import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getMsalClient, redirectUri, loginScopes } from "@/lib/msal";
import { getMailSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  try {
    const session = await getMailSession();
    const state = randomBytes(32).toString("hex");
    session.oauthState = state;
    await session.save();
    const url = await getMsalClient().getAuthCodeUrl({
      scopes: loginScopes,
      redirectUri,
      state,
      prompt: "select_account",
    });
    return NextResponse.redirect(url);
  } catch (error) {
    console.error("Microsoft login start failed:", error);
    return NextResponse.json({ error: "Microsoft login belum bisa dimulai. Periksa konfigurasi environment." }, { status: 500 });
  }
}
