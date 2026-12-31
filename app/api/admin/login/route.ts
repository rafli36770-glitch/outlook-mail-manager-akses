import { NextRequest, NextResponse } from "next/server";
import { makeSession } from "@/lib/server";
export async function POST(request: NextRequest) {
  const { password } = await request.json().catch(() => ({ password: "" }));
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ error: "ADMIN_PASSWORD belum dikonfigurasi." }, { status: 503 });
  if (typeof password !== "string" || password.length > 256 || password !== expected) return NextResponse.json({ error: "Password admin salah." }, { status: 401 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set("mail_admin", makeSession(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7 * 86400 });
  return response;
}
