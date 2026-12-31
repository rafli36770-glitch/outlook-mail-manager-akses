import { NextResponse } from "next/server";
import { getMailSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET() {
  const session = await getMailSession();
  if (!session.accessToken || !session.expiresAt || session.expiresAt <= Date.now()) {
    return NextResponse.json({ connected: false });
  }
  return NextResponse.json({ connected: true, email: session.email ?? null, name: session.name ?? null });
}
