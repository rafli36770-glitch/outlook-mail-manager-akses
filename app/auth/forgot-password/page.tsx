"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMessage(""); setError(false);
    try {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: window.location.origin + "/auth/reset-password",
      });
      if (result.error) throw new Error(result.error.message || "Permintaan gagal dikirim.");
      setMessage("Jika alamat email terdaftar, instruksi reset kata sandi akan dikirim. Periksa inbox dan folder spam.");
    } catch (err) {
      setError(true);
      setMessage(err instanceof Error ? err.message : "Gagal mengirim permintaan. Coba lagi.");
    } finally { setBusy(false); }
  }

  return <main className="auth-shell"><section className="auth-card">
    <a className="brand" href="/">MAIL<span>AKSES</span></a>
    <p className="eyebrow">PEMULIHAN AKUN</p><h1>Lupa kata sandi?</h1>
    <p className="muted">Masukkan email Admin. Kami akan mengirim instruksi untuk membuat kata sandi baru jika akun tersebut terdaftar.</p>
    <form onSubmit={submit} className="auth-form">
      <label>Email admin<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@email.com"/></label>
      {message && <p className={error ? "form-error" : "muted"} role="status">{message}</p>}
      <button disabled={busy}>{busy ? "Mengirim..." : "Kirim instruksi reset"}</button>
    </form>
    <p className="tiny"><a href="/auth/sign-in">Kembali ke login</a></p>
  </section></main>;
}
