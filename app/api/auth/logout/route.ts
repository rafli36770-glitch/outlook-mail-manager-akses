import { NextResponse } from "next/server";
import { getMailSession } from "@/lib/session";

export const runtime = "nodejs";

export async function POST() {
  const session = await getMailSession();
  session.destroy();
  return NextResponse.json({ ok: true });
}
