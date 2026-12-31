import { NextResponse } from "next/server";
import { getMailSession } from "@/lib/session";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getMailSession();
  if (!session.accessToken || !session.expiresAt || session.expiresAt <= Date.now()) {
    return NextResponse.json({ error: "Outlook account is not connected or session expired." }, { status: 401 });
  }

  let input: { to?: string; subject?: string; body?: string };
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const to = input.to?.trim();
  const subject = input.subject?.trim();
  const body = input.body?.trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to) || !subject || !body) {
    return NextResponse.json({ error: "Recipient, subject, and message are required." }, { status: 400 });
  }

  const response = await fetch("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST",
    headers: { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        subject,
        body: { contentType: "Text", content: body },
        toRecipients: [{ emailAddress: { address: to } }],
      },
      saveToSentItems: true,
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("Microsoft Graph sendMail failed:", response.status, detail);
    return NextResponse.json({ error: "Email gagal dikirim melalui Microsoft Graph." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
