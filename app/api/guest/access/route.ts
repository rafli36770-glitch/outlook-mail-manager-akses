import { NextRequest, NextResponse } from "next/server";
import { makeSession } from "@/lib/server";
export async function POST(request: NextRequest) {
  const { accessCode } = await request.json().catch(() => ({ accessCode: "" }));
  const expected = process.env.GUEST_ACCESS_KEY;
  if (!expected) return NextResponse.json({ error: "Akses Guest belum dikonfigurasi oleh admin." }, { status: 503 });
  if (typeof accessCode !== "string" || accessCode.length > 256 || accessCode !== expected) return NextResponse.json({ error: "Kode akses tidak cocok." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("mail_guest", makeSession("guest"), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7 * 86400 });
  return response;
}
