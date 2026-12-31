import { NextRequest, NextResponse } from "next/server";
import { db, graphMessages, isGuest, safeError } from "@/lib/server";
export async function GET(request: NextRequest) {\n  if (!(await isGuest())) return NextResponse.json({ error: "Masukkan kode akses tim terlebih dahulu." }, { status: 401 });
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2 || q.length > 120) return NextResponse.json({ error: "Masukkan minimal 2 karakter." }, { status: 400 });
  try {
    const result = await db().query('SELECT id,"homeAccountId","tokenCache" FROM "MailAccount" WHERE status=$1 ORDER BY "createdAt" DESC LIMIT 25', ["CONNECTED"]);
    const batches: any[] = [];
    for (let i = 0; i < result.rows.length; i += 5) {
      batches.push(...await Promise.allSettled(result.rows.slice(i, i + 5).map((a: any) => graphMessages(a, q))));
    }
    const messages = batches.flatMap((r: any) => r.status === "fulfilled" ? r.value : []);
    messages.sort((a: any,b: any) => Date.parse(b.received)-Date.parse(a.received));
    return NextResponse.json({ messages: messages.slice(0, 50) });
  } catch (e) { return NextResponse.json({ error: safeError(e) }, { status: 500 }); }
}
