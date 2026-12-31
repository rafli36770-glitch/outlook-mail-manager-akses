import { NextResponse } from "next/server";
import { db, graphMessages, isAdmin, safeError } from "@/lib/server";
function hasOtpMessage(messages: any[]) {
  return messages.some(m => {
    const sender = String(m.sender || "").toLowerCase();
    const subject = String(m.subject || "").toLowerCase();
    const body = String(m.body || "").toLowerCase();
    const trustedSender = /facebookmail\\.com|meta\\.com/.test(sender);
    const codeContext = /verification|security|login|one.time|kode|code|konfirmasi|masuk/.test(subject + " " + body);
    const numericCode = /\\b\\d{4,8}\\b/.test(body);
    return (trustedSender || /verification code|security code|one.time password/.test(subject)) && codeContext && numericCode;
  });
}
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const result = await db().query('SELECT id,email,"displayName",status,"lastSyncedAt","homeAccountId","tokenCache" FROM "MailAccount" ORDER BY "createdAt" DESC');
    const accounts = await Promise.all(result.rows.map(async (a: any) => {
      let otpReceived = false;
      if (a.status === "CONNECTED") {
        try { otpReceived = hasOtpMessage(await graphMessages(a)); } catch { /* status koneksi tetap ditampilkan; inbox akan memberi detail error */ }
      }
      return { id: a.id, email: a.email, displayName: a.displayName, status: a.status, lastSyncedAt: a.lastSyncedAt, otpReceived };
    }));
    return NextResponse.json({ accounts });
  } catch (e) { return NextResponse.json({ error: safeError(e) }, { status: 500 }); }
}
