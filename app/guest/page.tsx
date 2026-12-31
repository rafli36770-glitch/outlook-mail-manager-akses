"use client";

import { useState } from "react";
import EmailBody, { EmailCodeSummary } from "@/components/email-body";

type Mail = { id: string; mailboxId: string; mailboxEmail: string; subject: string; sender: string; senderName: string; receivedAt: string; preview: string; codeText?: string };
type Detail = { id: string; mailboxEmail: string; subject: string; sender: string; senderName: string; to: string[]; cc: string[]; receivedAt: string; body: string };

export default function GuestPage() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<Mail[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(false);
  const [opening, setOpening] = useState(false);
  const [notice, setNotice] = useState("");

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setNotice("Masukkan minimal 2 karakter pencarian."); return; }
    setLoading(true); setNotice(""); setSelected(null); setMessages([]);
    try {
      const response = await fetch(`/api/guest/search?q=${encodeURIComponent(query.trim())}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Pencarian gagal.");
      setMessages(data.messages || []);
      if (data.failedMailboxes > 0) setNotice(`${data.failedMailboxes} mailbox sedang gagal diakses. Hasil pencarian mungkin belum lengkap.`);
      else if (!data.messages?.length) setNotice("Tidak ada email yang cocok pada mailbox yang tersedia.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Pencarian gagal."); }
    finally { setLoading(false); }
  }

  async function openMessage(mail: Mail) {
    setOpening(true); setNotice("");
    try {
      const params = new URLSearchParams({ mailboxId: mail.mailboxId, messageId: mail.id });
      const response = await fetch(`/api/guest/message?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Email tidak dapat dibuka.");
      setSelected(data);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Email tidak dapat dibuka."); }
    finally { setOpening(false); }
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setNotice(`${label} berhasil disalin.`); }
    catch { setNotice("Clipboard tidak tersedia pada browser ini."); }
  }

  return <main className="guest-shell">
    <header className="guest-topbar">
      <a className="guest-brand" href="/" aria-label="Mail Akses">M <span>mailakses</span></a>
      <span className="guest-label"><i /> AKSES TAMU</span>
    </header>
    <section className="guest-content">
      <p className="guest-eyebrow">SHARED OUTLOOK WORKSPACE</p>
      <h1>Cari email<br /><em>yang kamu butuhkan.</em></h1>
      <p className="guest-description">Cari pesan dari seluruh mailbox Outlook yang terhubung. Kamu tidak perlu masuk ke akun Outlook.</p>
      <form className="guest-search" onSubmit={search}>
        <label htmlFor="guest-query">Pencarian email</label>
        <div className="guest-search-row">
          <input id="guest-query" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari alamat, subjek, atau kata kunci..." />
          <button type="submit" disabled={loading}>{loading ? "Mencari..." : "Cari email"} <span aria-hidden="true">→</span></button>
        </div>
      </form>
      {notice && <p className="guest-message" role="status">{notice}</p>}
      {messages.length > 0 && <section className="guest-results"><div className="results-heading"><strong>Hasil pencarian</strong><span>{messages.length} pesan</span></div>
        {messages.map((mail) => <div className="email-result" key={mail.mailboxId + mail.id}>
          <button type="button" className="email-result-open" onClick={() => void openMessage(mail)}>
            <span className="email-result-top"><strong>{mail.subject}</strong><time>{new Date(mail.receivedAt).toLocaleString("id-ID")}</time></span>
            <span className="email-sender">{mail.senderName ? mail.senderName + " · " : ""}{mail.sender}</span>
            <span className="email-preview">{mail.preview}</span><span className="email-mailbox">Mailbox: {mail.mailboxEmail}</span>
          </button>
          <EmailCodeSummary body={mail.codeText || mail.preview} />
        </div>)}
      </section>}
      {opening && <p className="guest-message">Membuka email...</p>}
      {selected && <article className="email-detail">
        <div className="detail-actions"><button onClick={() => setSelected(null)} className="back-button">← Kembali</button><button onClick={() => void copy(selected.body, "Isi email")} className="copy-button">Salin isi email</button></div>
        <h2>{selected.subject}</h2><p className="detail-line"><b>Dari:</b> {selected.senderName} &lt;{selected.sender}&gt;</p>
        <p className="detail-line"><b>Kepada:</b> {selected.to.join(", ") || "—"}</p>
        {selected.cc.length > 0 && <p className="detail-line"><b>CC:</b> {selected.cc.join(", ")}</p>}
        <p className="detail-line"><b>Mailbox:</b> {selected.mailboxEmail} <button className="inline-copy" onClick={() => void copy(selected.mailboxEmail, "Alamat mailbox")}>Salin alamat</button></p>
        <p className="detail-line"><b>Tanggal:</b> {new Date(selected.receivedAt).toLocaleString("id-ID")}</p>
        <div className="email-body"><EmailBody body={selected.body || "(Email tidak memiliki isi teks.)"} /></div>
      </article>}
      <p className="guest-note">Akses menampilkan email dari mailbox Outlook yang terhubung oleh Admin.</p>
    </section>
    <footer className="guest-footer"><span>MAIL AKSES</span><a href="/auth/sign-in">Masuk admin</a></footer>
  </main>;
}
