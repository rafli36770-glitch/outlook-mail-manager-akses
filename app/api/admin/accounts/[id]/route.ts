import { NextRequest, NextResponse } from "next/server";
import { db, isAdmin } from "@/lib/server";
export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await context.params;
  await db().query('DELETE FROM "MailAccount" WHERE "id"=$1', [id]);
  return NextResponse.json({ ok: true });
}
