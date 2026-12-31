import { NextResponse } from "next/server";
import { getMailSession } from "@/lib/session";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getMailSession();
  if (!session.accessToken || !session.expiresAt || session.expiresAt <= Date.now()) {
    return NextResponse.json({ error: "Outlook account is not connected." }, { status: 401 });
  }

  const folder = new URL(request.url).searchParams.get("folder") || "inbox";
  const allowed = new Set(["inbox", "sentitems", "drafts", "archive"]);
  if (!allowed.has(folder)) return NextResponse.json({ error: "Invalid mail folder." }, { status: 400 });

  const endpoint = folder === "archive"
    ? "https://graph.microsoft.com/v1.0/me/mailFolders/archive/messages"
    : `https://graph.microsoft.com/v1.0/me/mailFolders/${folder}/messages`;

  const response = await fetch(`${endpoint}?${new URLSearchParams({
    "$top": "25",
    "$orderby": "receivedDateTime desc",
    "$select": "id,subject,from,receivedDateTime,bodyPreview,isRead",
  })}`, {
    headers: { Authorization: `Bearer ${session.accessToken}` },
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text();
    console.error("Microsoft Graph mail request failed:", response.status, detail);
    return NextResponse.json({ error: "Gagal mengambil email dari Microsoft Graph." }, { status: response.status === 401 ? 401 : 502 });
  }

  const data = await response.json();
  return NextResponse.json({ messages: data.value ?? [] });
}
