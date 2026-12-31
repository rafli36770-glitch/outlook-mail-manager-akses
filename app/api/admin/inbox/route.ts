import { NextRequest, NextResponse } from "next/server";
import { db, graphMessages, isAdmin, safeError } from "@/lib/server";
export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const accountId = request.nextUrl.searchParams.get("accountId");
  if (!accountId) return NextResponse.json({ error: "accountId wajib." }, { status: 400 });
  try {
    const result = await db().query('SELECT id,"homeAccountId","tokenCache" FROM "MailAccount" WHERE id=$1 AND status=$2', [accountId, "CONNECTED"]);
    if (!result.rowCount) return NextResponse.json({ messages: [] });
    return NextResponse.json({ messages: await graphMessages(result.rows[0]) });
  } catch (e) { return NextResponse.json({ error: safeError(e) }, { status: 500 }); }
}
