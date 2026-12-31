import { NextRequest, NextResponse } from "next/server";
import { getMsalClient, redirectUri, loginScopes } from "@/lib/msal";
import { getMailSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await getMailSession();
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const authError = request.nextUrl.searchParams.get("error");

  if (authError) {
    return NextResponse.redirect(new URL("/?auth=cancelled", request.url));
  }
  if (!code || !state || !session.oauthState || state !== session.oauthState) {
    return NextResponse.redirect(new URL("/?auth=invalid_state", request.url));
  }

  try {
    const result = await getMsalClient().acquireTokenByCode({
      code,
      scopes: loginScopes,
      redirectUri,
    });
    if (!result?.accessToken) throw new Error("Microsoft did not return an access token.");

    session.accessToken = result.accessToken;
    session.expiresAt = result.expiresOn?.getTime() ?? Date.now() + 50 * 60 * 1000;
    session.email = result.account?.username;
    session.name = result.account?.name;
    delete session.oauthState;
    await session.save();

    return NextResponse.redirect(new URL("/?auth=success", request.url));
  } catch (error) {
    console.error("Microsoft OAuth callback failed:", error);
    session.destroy();
    return NextResponse.redirect(new URL("/?auth=failed", request.url));
  }
}
