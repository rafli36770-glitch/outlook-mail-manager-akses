"use client";

import type { ReactNode } from "react";

type Match = { start: number; end: number; value: string; label: string };

function findCodes(body: string): Match[] {
  const pattern = /\b(otp|one[- ]time password|verification code|security code|referral code|promo code|kode otp|kode verifikasi|kode referral|kode unik)\b\s*(?:adalah|is|:|：|-)?\s*([A-Z0-9][A-Z0-9-]{3,15})/gi;
  const matches: Match[] = [];
  for (const match of body.matchAll(pattern)) {
    const value = match[2];
    const offset = match.index ?? 0;
    const start = offset + match[0].lastIndexOf(value);
    matches.push({ start, end: start + value.length, value, label: match[1] });
  }
  return matches;
}

export default function EmailBody({ body }: { body: string }) {
  const matches = findCodes(body);
  if (!matches.length) return <>{body}</>;
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [index, match] of matches.entries()) {
    if (match.start < cursor) continue;
    if (match.start > cursor) parts.push(body.slice(cursor, match.start));
    parts.push(<button type="button" className="detected-code" key={index} title={`Salin ${match.label}`} onClick={() => void navigator.clipboard.writeText(match.value)}><span>{match.value}</span><small>Salin kode</small></button>);
    cursor = match.end;
  }
  if (cursor < body.length) parts.push(body.slice(cursor));
  return <>{parts}</>;
}
