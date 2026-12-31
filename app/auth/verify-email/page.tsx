"use client";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function VerifyEmailPage() {
 const [email,setEmail]=useState("");
 useEffect(()=>{setEmail(new URLSearchParams(window.location.search).get("email")||"");},[]);
 const [otp,setOtp]=useState("");
 const [busy,setBusy]=useState(false);
 const [sending,setSending]=useState(false);
 const [message,setMessage]=useState("");
 const [sent,setSent]=useState(false);

 async function sendCode(){
  if(!email.trim()){setMessage("Masukkan alamat email admin.");return;}
  setSending(true);setMessage("");
  try{
   const result=await authClient.emailOtp.sendVerificationOtp({email:email.trim(),type:"email-verification"});
   if(result.error)throw new Error(result.error.message||"Kode verifikasi gagal dikirim.");
   setSent(true);setMessage("Jika alamat email terdaftar dan belum diverifikasi, kode akan dikirim. Periksa Inbox dan Spam.");
  }catch(error){setMessage(error instanceof Error?error.message:"Gagal mengirim kode.");}
  finally{setSending(false);}
 }

 async function verify(e:React.FormEvent){
  e.preventDefault();setBusy(true);setMessage("");
  try{
   const result=await authClient.emailOtp.verifyEmail({email:email.trim(),otp:otp.trim()});
   if(result.error)throw new Error(result.error.message||"Kode verifikasi tidak valid.");
   setMessage("Email berhasil diverifikasi. Silakan masuk menggunakan password baru.");
   setTimeout(()=>{window.location.href="/auth/sign-in";},900);
  }catch(error){setMessage(error instanceof Error?error.message:"Verifikasi gagal. Coba minta kode baru.");}
  finally{setBusy(false);}
 }

 return <main className="auth-shell"><section className="auth-card">
  <a className="brand" href="/">MAIL<span>AKSES</span></a>
  <p className="eyebrow">VERIFIKASI ADMIN</p><h1>Verifikasi email</h1>
  <p className="muted">Akun admin perlu diverifikasi sebelum bisa masuk. Kirim kode OTP ke email yang terdaftar.</p>
  <form className="auth-form" onSubmit={verify}>
   <label>Email admin<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@email.com"/></label>
   <button type="button" className="secondary" disabled={sending} onClick={sendCode}>{sending?"Mengirim...":"Kirim kode verifikasi"}</button>
   <label>Kode OTP<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={otp} onChange={e=>setOtp(e.target.value)} placeholder="Masukkan 6 digit kode"/></label>
   {message&&<p className="form-error" role="status">{message}</p>}
   <button disabled={busy}>{busy?"Memverifikasi...":"Verifikasi email"}</button>
  </form>
  <p className="tiny"><a href="/auth/sign-in">Kembali ke halaman masuk</a></p>
 </section></main>;
}
