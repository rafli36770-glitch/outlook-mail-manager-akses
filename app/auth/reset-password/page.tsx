"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";

function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const resetError = params.get("error") || "";
  const [password,setPassword] = useState("");
  const [confirm,setConfirm] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState(resetError ? "Tautan reset tidak valid atau sudah kedaluwarsa. Minta tautan reset yang baru." : "");
  const [done,setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMessage("");
    if (!token) { setMessage("Token reset tidak ditemukan. Minta tautan reset yang baru."); return; }
    if (password.length < 8) { setMessage("Kata sandi minimal 8 karakter."); return; }
    if (password !== confirm) { setMessage("Konfirmasi kata sandi tidak cocok."); return; }
    setBusy(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) throw new Error(result.error.message || "Reset kata sandi gagal.");
      setDone(true);
    } catch(err) { setMessage(err instanceof Error ? err.message : "Reset gagal. Minta tautan baru."); }
    finally { setBusy(false); }
  }

  return <main className="auth-shell"><section className="auth-card">
    <a className="brand" href="/">MAIL<span>AKSES</span></a>
    <p className="eyebrow">PEMULIHAN AKUN</p><h1>Buat kata sandi baru</h1>
    {done ? <><p className="muted">Kata sandi berhasil diperbarui. Silakan masuk menggunakan kata sandi baru.</p><a className="primary-action" href="/auth/sign-in">Kembali ke login →</a></> :
    <form onSubmit={submit} className="auth-form">
      <label>Kata sandi baru<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimal 8 karakter"/></label>
      <label>Ulangi kata sandi<input type="password" autoComplete="new-password" required value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="Ulangi kata sandi"/></label>
      {message && <p className="form-error" role="alert">{message}</p>}
      <button disabled={busy}>{busy ? "Menyimpan..." : "Simpan kata sandi baru"}</button>
    </form>}
    <p className="tiny"><a href="/auth/sign-in">Kembali ke login</a></p>
  </section></main>;
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="auth-shell"><section className="auth-card">Memuat...</section></main>}><ResetPasswordForm /></Suspense>;
}
