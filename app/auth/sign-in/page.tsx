"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";
export default function SignInPage() {
 const params=useSearchParams();
 const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false); const [message,setMessage]=useState("");
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setMessage("");
  try {const result=await authClient.signIn.email({email,password});if(result.error)throw new Error(result.error.message||"Gagal masuk");window.location.href="/dashboard";}
  catch(error){
   const msg=error instanceof Error?error.message:"Gagal masuk. Coba lagi.";
   if(/verification required|email not verified|email_not_verified/i.test(msg)){
    window.location.href="/auth/verify-email?email="+encodeURIComponent(email);
    return;
   }
   setMessage(msg);
  }finally{setBusy(false);}
 }
 return <main className="auth-shell"><section className="auth-card"><a className="brand" href="/">MAIL<span>AKSES</span></a><p className="eyebrow">AREA ADMIN</p><h1>Masuk ke akun</h1><p className="muted">Kelola akun Outlook dan akses kolaborator dari satu tempat.</p>
 <form onSubmit={submit} className="auth-form"><label>Email admin<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@email.com"/></label><label>Kata sandi<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Kata sandi"/></label>{message&&<p className="form-error" role="alert">{message}</p>}<button disabled={busy}>{busy?"Memproses...":"Masuk"}</button></form><p className="tiny"><a href="/auth/forgot-password">Lupa kata sandi?</a></p><p className="tiny">Akses hanya untuk akun yang telah didaftarkan pengelola.</p></section></main>;
}
