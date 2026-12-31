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
    const accounts: any[] = [];
    for (let i = 0; i < result.rows.length; i += 5) {
      const batch = await Promise.all(result.rows.slice(i, i + 5).map(async (a: any) => {
        let otpReceived = false;
        if (a.status === "CONNECTED") {
          try { otpReceived = hasOtpMessage(await graphMessages(a)); } catch { /* status koneksi tetap ditampilkan */ }
        }
        return { id: a.id, email: a.email, displayName: a.displayName, status: a.status, lastSyncedAt: a.lastSyncedAt, otpReceived };
      }));
      accounts.push(...batch);
    }
    return NextResponse.json({ accounts });
  } catch (e) { return NextResponse.json({ error: safeError(e) }, { status: 500 }); }
}
