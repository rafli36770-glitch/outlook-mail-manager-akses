import { NextRequest, NextResponse } from "next/server";
import { db, encrypt, getOwnerId, msal } from "@/lib/server";
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = request.cookies.get("mail_oauth_state")?.value;
  const redirectUri = process.env.MICROSOFT_REDIRECT_URI || new URL("/api/microsoft/callback", request.url).toString();
  const fail = (message: string) => NextResponse.redirect(new URL("/?oauth=error&reason=" + encodeURIComponent(message), request.url));
  if (!code || !state || !expectedState || state !== expectedState) return fail("Validasi OAuth gagal.");
  try {
    const app = msal();
    const result = await app.acquireTokenByCode({ code, scopes: ["openid", "profile", "offline_access", "User.Read", "Mail.Read"], redirectUri });
    if (!result.account?.homeAccountId || !result.account.username) return fail("Microsoft tidak mengembalikan identitas akun.");
    const ownerId = await getOwnerId();
    const tokenCache = encrypt(await app.getTokenCache().serialize());
    await db().query(
      `INSERT INTO "MailAccount" ("id","userId","homeAccountId","email","displayName","tokenCache","status","lastSyncedAt")
       VALUES (gen_random_uuid()::text,$1,$2,$3,$4,$5,'CONNECTED',NOW())
       ON CONFLICT ("homeAccountId") DO UPDATE SET "email"=EXCLUDED."email","displayName"=EXCLUDED."displayName","tokenCache"=EXCLUDED."tokenCache","status"='CONNECTED',"lastSyncedAt"=NOW()`,
      [ownerId, result.account.homeAccountId, result.account.username, result.account.name || result.account.username, tokenCache]
    );
    const response = NextResponse.redirect(new URL("/?connected=1", request.url));
    response.cookies.set("mail_oauth_state", "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
    return response;
  } catch (e) { return fail(e instanceof Error ? e.message : "Koneksi Microsoft gagal."); }
}
