"use client";

import { useEffect, useState } from "react";

type Mailbox = { id: string; email: string; display_name: string; is_shared: boolean };

export default function AdminMailboxes() {
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");

  async function load() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/mailboxes", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal memuat mailbox.");
      setMailboxes(data.mailboxes || []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal memuat mailbox.");
    } finally { setBusy(false); }
  }

  useEffect(() => { void load(); }, []);

  async function toggle(box: Mailbox) {
    setMessage("");
    const response = await fetch(`/api/admin/mailboxes/${box.id}`, {
      method: "PATCH", headers: { "content-type": "application/json" },
      body: JSON.stringify({ isShared: !box.is_shared }),
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || "Gagal mengubah akses."); return; }
    setMailboxes((current) => current.map((item) => item.id === box.id ? data.mailbox : item));
  }

  async function remove(box: Mailbox) {
    if (!window.confirm(`Putuskan koneksi ${box.email}?`)) return;
    const response = await fetch(`/api/admin/mailboxes/${box.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) { setMessage(data.error || "Gagal menghapus mailbox."); return; }
    setMailboxes((current) => current.filter((item) => item.id !== box.id));
  }

  return <section className="admin-mailboxes">
    <div className="admin-section-heading"><div><p className="eyebrow">MAILBOX TERHUBUNG</p><h2>Akun Outlook</h2></div><a className="connect-button" href="/api/microsoft/connect">＋ Hubungkan Outlook</a></div>
    <p className="muted">Mailbox yang dihubungkan tersimpan secara privat. Aktifkan akses Guest hanya untuk mailbox yang memang ingin dibagikan.</p>
    {message && <p className="form-error" role="status">{message}</p>}
    {busy ? <p className="muted">Memuat akun...</p> : mailboxes.length === 0 ? <div className="empty-mailboxes"><strong>Belum ada Outlook terhubung</strong><span>Hubungkan akun Microsoft untuk mulai mengelola email bersama.</span></div> :
      <div className="mailbox-list">{mailboxes.map((box) => <article className="mailbox-item" key={box.id}>
        <div className="mailbox-avatar">M</div><div className="mailbox-details"><strong>{box.display_name || box.email}</strong><span>{box.email}</span><small>{box.is_shared ? "Dapat dicari Guest" : "Privat · hanya Admin"}</small></div>
        <button className={box.is_shared ? "share-toggle enabled" : "share-toggle"} onClick={() => void toggle(box)}>{box.is_shared ? "Matikan Guest" : "Bagikan ke Guest"}</button>
        <button className="remove-mailbox" onClick={() => void remove(box)} aria-label={`Putuskan ${box.email}`}>×</button>
      </article>)}</div>}
  </section>;
}
