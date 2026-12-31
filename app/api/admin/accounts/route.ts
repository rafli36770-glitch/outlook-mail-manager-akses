import { NextResponse } from "next/server";
import { db, isAdmin, safeError } from "@/lib/server";
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = await db().query('SELECT id,email,"displayName",status,"lastSyncedAt" FROM "MailAccount" ORDER BY "createdAt" DESC');
    return NextResponse.json({ accounts: result.rows });
  } catch (e) { return NextResponse.json({ error: safeError(e) }, { status: 500 }); }
}
