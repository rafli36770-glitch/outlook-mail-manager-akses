"use client";

import { useEffect, useMemo, useState } from "react";
import { authClient } from "@/lib/auth/client";

type Mailbox = { id: string; email: string; display_name: string; connection_status: string };

export default function AdminMailboxes() {
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");

  async function load() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/mailboxes", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal memuat mailbox.");
      setMailboxes(data.mailboxes || []);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Gagal memuat mailbox."); }
    finally { setBusy(false); }
  }

  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("microsoft_error");
    if (error) setMessage(error);
    else if (params.get("microsoft") === "connected") setMessage("Outlook berhasil dihubungkan.");
    if (error || params.get("microsoft") === "connected") window.history.replaceState({}, "", window.location.pathname);
  }, []);

  async function remove(box: Mailbox) {
    if (!window.confirm(`Putuskan koneksi ${box.email}?`)) return;
    const response = await fetch(`/api/admin/mailboxes/${box.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || "Gagal menghapus mailbox."); return; }
    setMailboxes(current => current.filter(item => item.id !== box.id));
    setMessage(`Koneksi ${box.email} diputuskan.`);
  }

  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); setMessage("Alamat email berhasil disalin."); }
    catch { setMessage("Clipboard tidak tersedia pada browser ini."); }
  }

  async function signOut() {
    const result = await authClient.signOut();
    if (result.error) { setMessage(result.error.message || "Gagal keluar."); return; }
    window.location.href = "/auth/sign-in";
  }

  const connectedCount = mailboxes.filter(box => box.connection_status === "connected").length;
  const filtered = useMemo(() => mailboxes.filter(box => `${box.email} ${box.display_name}`.toLowerCase().includes(query.trim().toLowerCase())), [mailboxes, query]);

  return <section className="admin-mailboxes">
    <div className="admin-section-heading"><div><p className="eyebrow">MANAJEMEN MAILBOX</p><h2>Daftar Email</h2></div><div className="detail-actions"><a className="connect-button" href="/api/microsoft/connect">＋ Hubungkan Email</a><a className="back-button" href="/dashboard">← Inbox Admin</a><button type="button" className="back-button" onClick={() => void signOut()}>Keluar</button></div></div>
    <p className="muted">Semua akun Outlook yang terhubung otomatis tersedia untuk Guest. Randomize hanya tersedia di Inbox Admin.</p>
    {message && <p className="form-error" role="status">{message}</p>}
    <form className="admin-search-form mailbox-search" onSubmit={event => event.preventDefault()}><input aria-label="Cari email terdaftar" value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari alamat atau nama email..." /></form>
    <div className="admin-result-toolbar"><strong>{connectedCount} akun aktif · {mailboxes.length} total akun</strong></div>
    {busy ? <p className="muted">Memuat daftar email...</p> : filtered.length === 0 ? <div className="empty-mailboxes"><strong>{mailboxes.length ? "Email tidak ditemukan" : "Belum ada Outlook terhubung"}</strong><span>{mailboxes.length ? "Coba kata pencarian lain." : "Gunakan Hubungkan Email untuk menambahkan akun Outlook."}</span></div> :
      <div className="mailbox-list">{filtered.map(box => <article className="mailbox-item" key={box.id}><div className="mailbox-avatar">M</div><div className="mailbox-details"><strong>{box.display_name || box.email}</strong><span>{box.email}</span><small>{box.connection_status === "connected" ? "Aktif · Tersedia untuk Guest" : "Perlu hubungkan ulang Outlook"}</small></div><button className="copy-button" onClick={() => void copy(box.email)}>Salin alamat</button><button className="remove-mailbox" onClick={() => void remove(box)} aria-label={`Putuskan ${box.email}`}>×</button></article>)}</div>}
  </section>;
}
