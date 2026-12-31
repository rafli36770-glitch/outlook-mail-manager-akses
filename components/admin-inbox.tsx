"use client";

import { useEffect, useState } from "react";
import EmailBody from "@/components/email-body";

type Mail = { id: string; mailboxId: string; mailboxEmail: string; subject: string; sender: string; senderName: string; receivedAt: string; preview: string };
type Detail = { id: string; mailboxEmail: string; subject: string; sender: string; senderName: string; to: string[]; cc: string[]; receivedAt: string; body: string };
type RandomMailbox = { id: string; email: string; display_name: string };

export default function AdminInbox() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Mail[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [message, setMessage] = useState("");
  const [searching, setSearching] = useState(false);
  const [opening, setOpening] = useState(false);
  const [randomizing, setRandomizing] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [randomMailbox, setRandomMailbox] = useState<RandomMailbox | null>(null);
  const [selectedMailboxId, setSelectedMailboxId] = useState<string | null>(null);
  const [drawnCount, setDrawnCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "sender" | "subject">("newest");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/randomize", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Status randomize gagal dimuat.");
        if (active) { setDrawnCount(data.drawnCount || 0); setTotalCount(data.totalCount || 0); }
      })
      .catch(error => { if (active) setMessage(error instanceof Error ? error.message : "Status randomize gagal dimuat."); });
    return () => { active = false; };
  }, []);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setMessage("Masukkan minimal 2 karakter pencarian."); return; }
    setSearching(true); setMessage(""); setSelected(null); setResults([]);
    try {
      const params = new URLSearchParams({ q: query.trim() });
      if (selectedMailboxId) params.set("mailboxId", selectedMailboxId);
      const response = await fetch(`/api/admin/search?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Pencarian gagal.");
      setResults(data.messages || []);
      if (data.failedMailboxes > 0) setMessage(`${data.failedMailboxes} mailbox gagal diperiksa. Hasil mungkin belum lengkap.`);
      else if (!data.messages?.length) setMessage("Tidak ada email yang cocok.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Pencarian gagal."); }
    finally { setSearching(false); }
  }

  async function randomize() {
    setRandomizing(true); setMessage("");
    try {
      const response = await fetch("/api/admin/randomize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "draw" }) });
      const data = await response.json();
      if (!response.ok) {
        if (typeof data.drawnCount === "number") setDrawnCount(data.drawnCount);
        if (typeof data.totalCount === "number") setTotalCount(data.totalCount);
        throw new Error(data.error || "Randomize gagal.");
      }
      setRandomMailbox(data.mailbox);
      setQuery(data.mailbox.email);
      setSelectedMailboxId(data.mailbox.id);
      setResults([]);
      setSelected(null);
      setMessage("Akun terpilih dimasukkan ke kolom Search. Tekan Search untuk melihat email dari akun ini.");
      setDrawnCount(data.drawnCount);
      setTotalCount(data.totalCount);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Randomize gagal."); }
    finally { setRandomizing(false); }
  }

  async function resetRandomize() {
    setResetting(true); setMessage("");
    try {
      const response = await fetch("/api/admin/randomize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reset" }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Reset randomize gagal.");
      setRandomMailbox(null); setSelectedMailboxId(null); setQuery(""); setDrawnCount(0); setTotalCount(data.totalCount || 0);
      setMessage("Putaran randomize berhasil direset.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Reset randomize gagal."); }
    finally { setResetting(false); }
  }

  async function openMessage(mail: Mail) {
    setOpening(true); setMessage("");
    try {
      const params = new URLSearchParams({ mailboxId: mail.mailboxId, messageId: mail.id });
      const response = await fetch(`/api/admin/message?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Email tidak dapat dibuka.");
      setSelected(data);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Email tidak dapat dibuka."); }
    finally { setOpening(false); }
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setMessage(`${label} berhasil disalin.`); }
    catch { setMessage("Clipboard tidak tersedia pada browser ini."); }
  }

  const sorted = [...results].sort((a,b) => sortOrder === "oldest" ? a.receivedAt.localeCompare(b.receivedAt) : sortOrder === "sender" ? a.sender.localeCompare(b.sender, "id") : sortOrder === "subject" ? a.subject.localeCompare(b.subject, "id") : b.receivedAt.localeCompare(a.receivedAt));

  return <section className="admin-inbox">
    <div className="admin-section-heading"><div><p className="eyebrow">PESAN OUTLOOK</p><h2>Inbox Admin</h2></div><a className="connect-button" href="/dashboard/mailboxes">Daftar Email →</a></div>
    <p className="muted">Cari pesan dari seluruh akun Outlook yang terhubung. Randomize memilih akun secara acak dan menyimpan riwayatnya di server.</p>
    <form className="admin-search-form" onSubmit={search}>
      <input value={query} onChange={e => { setQuery(e.target.value); setSelectedMailboxId(null); }} placeholder="Cari subjek, alamat, kode OTP, atau referral..." />
      <button type="submit" disabled={searching}>{searching ? "Mencari..." : "Search"}</button>
      <button type="button" className="randomize-button" onClick={() => void randomize()} disabled={randomizing || resetting || (totalCount > 0 && drawnCount >= totalCount)}>{randomizing ? "Mengacak..." : "🎲 Randomize"}</button>
      <button type="button" className="back-button" onClick={() => void resetRandomize()} disabled={resetting || randomizing || drawnCount === 0}>{resetting ? "Reset..." : "Reset"}</button>
    </form>
    <p className="muted randomize-status">{drawnCount} dari {totalCount} akun aktif sudah terpilih pada putaran ini.</p>
    {message && <p className="form-error" role="status">{message}</p>}
    {results.length > 0 && <><div className="admin-result-toolbar"><span className="muted">{results.length} hasil ditemukan</span><label>Urutkan <select value={sortOrder} onChange={e => setSortOrder(e.target.value as typeof sortOrder)}><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="sender">Pengirim A–Z</option><option value="subject">Subjek A–Z</option></select></label></div>
      <div className="mailbox-list">{sorted.map(mail => <button className="email-result" key={mail.mailboxId + mail.id} onClick={() => void openMessage(mail)}><span className="email-result-top"><strong>{mail.subject}</strong><time>{new Date(mail.receivedAt).toLocaleString("id-ID")}</time></span><span className="email-sender">{mail.senderName ? mail.senderName + " · " : ""}{mail.sender}</span><span className="email-preview">{mail.preview}</span><span className="email-mailbox">Mailbox: {mail.mailboxEmail}</span></button>)}</div>
    </>}
    {opening && <p className="muted">Membuka email...</p>}
    {selected && <article className="email-detail"><div className="detail-actions"><button className="back-button" onClick={() => setSelected(null)}>← Kembali</button><button className="copy-button" onClick={() => void copy(selected.body, "Isi email")}>Salin isi email</button></div><h2>{selected.subject}</h2><p className="detail-line"><b>Dari:</b> {selected.senderName} &lt;{selected.sender}&gt;</p><p className="detail-line"><b>Kepada:</b> {selected.to.join(", ") || "—"}</p>{selected.cc.length > 0 && <p className="detail-line"><b>CC:</b> {selected.cc.join(", ")}</p>}<p className="detail-line"><b>Mailbox:</b> {selected.mailboxEmail} <button className="inline-copy" onClick={() => void copy(selected.mailboxEmail, "Alamat mailbox")}>Salin alamat</button></p><p className="detail-line"><b>Tanggal:</b> {new Date(selected.receivedAt).toLocaleString("id-ID")}</p><div className="email-body"><EmailBody body={selected.body || "(Email tidak memiliki isi teks.)"} /></div></article>}
  </section>;
}
