"use client";

import { useState } from "react";

export default function GuestPage() {
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) {
      setMessage("Masukkan alamat email atau kata kunci pencarian.");
      return;
    }
    setMessage("Halaman Guest sudah terbuka tanpa login. Integrasi pencarian inbox masih perlu disambungkan ke layanan Outlook.");
  }

  return (
    <main className="guest-shell">
      <header className="guest-topbar">
        <a className="guest-brand" href="/" aria-label="Mail Akses">M <span>mailakses</span></a>
        <span className="guest-label"><i /> AKSES TAMU</span>
      </header>
      <section className="guest-content">
        <p className="guest-eyebrow">SHARED OUTLOOK WORKSPACE</p>
        <h1>Cari email<br /><em>yang kamu butuhkan.</em></h1>
        <p className="guest-description">Masukkan alamat email atau kata kunci untuk mencari pesan yang dibagikan oleh admin.</p>
        <form className="guest-search" onSubmit={submit}>
          <label htmlFor="guest-query">Pencarian email</label>
          <div className="guest-search-row">
            <input id="guest-query" value={query} onChange={(event) => { setQuery(event.target.value); setMessage(""); }} placeholder="Cari alamat email atau kata kunci..." />
            <button type="submit">Cari email <span aria-hidden="true">→</span></button>
          </div>
        </form>
        {message && <p className="guest-message" role="status">{message}</p>}
        <p className="guest-note">Tidak perlu login atau membuat akun untuk membuka halaman tamu.</p>
      </section>
      <footer className="guest-footer"><span>MAIL AKSES</span><a href="/auth/sign-in">Masuk admin</a></footer>
    </main>
  );
}
