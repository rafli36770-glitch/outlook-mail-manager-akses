import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

type GuestRateLimit = { request_count: number };

export async function enforceGuestRateLimit(request: Request, limit: number) {
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = realIp || forwarded || "unknown";
  const salt = process.env.MAIL_TOKEN_ENCRYPTION_KEY;
  if (!salt) {
    return NextResponse.json({ error: "Layanan sementara tidak tersedia." }, { status: 503 });
  }

  const rateKey = createHash("sha256").update(`${salt}:${ip}`).digest("hex");
  let rows: Array<GuestRateLimit>;
  try {
    const rows = await sql`
      INSERT INTO public.guest_api_rate_limit (rate_key, window_started_at, request_count, updated_at)
      VALUES (${rateKey}, now(), 1, now())
      ON CONFLICT (rate_key) DO UPDATE SET
        request_count = CASE
          WHEN public.guest_api_rate_limit.window_started_at <= now() - interval '1 minute' THEN 1
          ELSE public.guest_api_rate_limit.request_count + 1
        END,
        window_started_at = CASE
          WHEN public.guest_api_rate_limit.window_started_at <= now() - interval '1 minute' THEN now()
          ELSE public.guest_api_rate_limit.window_started_at
        END,
        updated_at = now()
      RETURNING request_count
    `;
  } catch {
    return NextResponse.json({ error: "Pembatasan akses sedang bermasalah. Coba lagi nanti." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const count = Number((rows[0] as GuestRateLimit | undefined)?.request_count ?? limit + 1);
  if (count <= limit) return null;

  return NextResponse.json(
    { error: "Terlalu banyak permintaan. Coba lagi dalam satu menit." },
    { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } },
  );
}
