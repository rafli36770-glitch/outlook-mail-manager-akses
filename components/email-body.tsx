"use client";

import type { ReactNode } from "react";

type DetectedCode = { kind: "OTP" | "Referral"; value: string; start: number; end: number };

function extractCodes(body: string): { codes: DetectedCode[]; ranges: Array<{start:number;end:number}> } {
  const patterns: Array<{kind:"OTP"|"Referral"; regex:RegExp}> = [
    { kind: "OTP", regex: /\\b(?:otp|one[- ]time password|verification code|verify code|security code|kode otp|kode verifikasi|kode keamanan)\\b\\s*(?:anda|your)?\\s*(?:adalah|is|:|：|-)??\\s*([A-Z0-9][A-Z0-9-]{3,7})\\b/gi },
    { kind: "Referral", regex: /\\b(?:referral code|referral|kode referral|kode referal|kode undangan|invite code|promo code)\\b\\s*(?:adalah|is|:|：|-)??\\s*([A-Z0-9][A-Z0-9-]{3,15})\\b/gi },
  ];
  const codes: DetectedCode[] = [];
  for (const {kind,regex} of patterns) {
    for (const match of body.matchAll(regex)) {
      const value = match[1];
      const start = (match.index ?? 0) + match[0].lastIndexOf(value);
      if (!codes.some(code => code.start === start)) codes.push({kind,value,start,end:start+value.length});
    }
  }
  codes.sort((a,b)=>a.start-b.start);
  return {codes,ranges:codes.map(({start,end})=>({start,end}))};
}

async function copyCode(value: string) {
  try { await navigator.clipboard.writeText(value); }
  catch { /* Clipboard may be unavailable in restricted browser contexts. */ }
}

export default function EmailBody({ body }: { body: string }) {
  const {codes} = extractCodes(body);
  const otpCodes = codes.filter(code=>code.kind==="OTP");
  const referralCodes = codes.filter(code=>code.kind==="Referral");
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [index,code] of codes.entries()) {
    if (code.start < cursor) continue;
    if (code.start > cursor) parts.push(body.slice(cursor,code.start));
    parts.push(<span className="code-redacted" key={index}>[ {code.kind === "OTP" ? "OTP" : "Kode referral"} ditampilkan di atas ]</span>);
    cursor=code.end;
  }
  if(cursor<body.length) parts.push(body.slice(cursor));

  return <div className="detected-codes">
    {otpCodes.length>0 && <section className="detected-code-group otp-group" aria-label="Kode OTP">
      <strong className="detected-code-heading">KODE OTP</strong>
      {otpCodes.map((code,index)=><button type="button" className="detected-code otp-code" style={{padding:"12px 16px"}} key={index} onClick={()=>void copyCode(code.value)} title="Salin kode OTP"><span style={{fontSize:"2rem",letterSpacing:"3px"}}>{code.value}</span><small>Salin OTP</small></button>)}
    </section>}
    {referralCodes.length>0 && <section className="detected-code-group referral-group" aria-label="Kode referral">
      <strong className="detected-code-heading">KODE REFERRAL</strong>
      {referralCodes.map((code,index)=><button type="button" className="detected-code referral-code" style={{padding:"7px 10px"}} key={index} onClick={()=>void copyCode(code.value)} title="Salin kode referral"><span style={{fontSize:"1rem",letterSpacing:"1px"}}>{code.value}</span><small>Salin</small></button>)}
    </section>}
    <div className="email-body-content">{parts}</div>
  </div>;
}
