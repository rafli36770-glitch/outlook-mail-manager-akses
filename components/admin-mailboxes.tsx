"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";

type Mailbox = { id: string; email: string; display_name: string; is_shared: boolean; connection_status: string };
type Mail = { id: string; mailboxId: string; mailboxEmail: string; subject: string; sender: string; senderName: string; receivedAt: string; preview: string };
type Detail = { id: string; mailboxEmail: string; subject: string; sender: string; senderName: string; to: string[]; cc: string[]; receivedAt: string; body: string };

export default function AdminMailboxes() {
  const [mailboxes, setMailboxes] = useState<Mailbox[]>([]);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Mail[]>([]);
  const [selected, setSelected] = useState<Detail | null>(null);
  const [searching, setSearching] = useState(false);
  const [opening, setOpening] = useState(false);
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest" | "sender" | "subject">("newest");
  const [usedRandomIds, setUsedRandomIds] = useState<string[]>([]);
  const [randomMailbox, setRandomMailbox] = useState<Mailbox | null>(null);
  const [randomStateLoaded, setRandomStateLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("mail-akses-random-used");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setUsedRandomIds(parsed.filter((id): id is string => typeof id === "string"));
      }
    } catch { /* Abaikan data lokal yang rusak. */ }
    finally { setRandomStateLoaded(true); }
  }, []);

  useEffect(() => {
    if (!randomStateLoaded) return;
    try { window.localStorage.setItem("mail-akses-random-used", JSON.stringify(usedRandomIds)); }
    catch { /* Fitur undian tetap berjalan selama halaman terbuka. */ }
  }, [usedRandomIds, randomStateLoaded]);

  useEffect(() => {
    if (busy) return;
    const connectedIds = new Set(mailboxes.filter((box) => box.connection_status === "connected").map((box) => box.id));
    setUsedRandomIds((current) => current.filter((id) => connectedIds.has(id)));
    setRandomMailbox((current) => current && connectedIds.has(current.id) ? current : null);
  }, [mailboxes, busy]);

  function pickRandomMailbox() {
    const used = new Set(usedRandomIds);
    const remaining = mailboxes.filter((box) => box.connection_status === "connected" && !used.has(box.id));
    if (remaining.length === 0) {
      setRandomMailbox(null);
      setMessage("Semua akun Outlook sudah terpilih. Reset undian untuk memulai putaran baru.");
      return;
    }
    const picked = remaining[Math.floor(Math.random() * remaining.length)];
    setUsedRandomIds((current) => [...new Set([...current, picked.id])]);
    setRandomMailbox(picked);
    setMessage("");
  }

  function resetRandomMailbox() {
    setUsedRandomIds([]);
    setRandomMailbox(null);
    setMessage("Undian Random Outlook sudah direset.");
  }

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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const microsoftError = params.get("microsoft_error");
    const connected = params.get("microsoft") === "connected";
    if (microsoftError) setMessage(microsoftError);
    else if (connected) setMessage("Outlook berhasil dihubungkan.");
    if (microsoftError || connected) window.history.replaceState({}, "", window.location.pathname);
  }, []);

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

  async function signOut() {
    setMessage("");
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error(result.error.message || "Gagal keluar.");
      window.location.href = "/auth/sign-in";
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal keluar.");
    }
  }

  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setMessage(`${label} berhasil disalin.`); }
    catch { setMessage("Clipboard tidak tersedia pada browser ini."); }
  }

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) { setMessage("Masukkan minimal 2 karakter pencarian."); return; }
    setSearching(true); setMessage(""); setSelected(null); setResults([]);
    try {
      const response = await fetch(`/api/admin/search?q=${encodeURIComponent(query.trim())}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Pencarian gagal.");
      setResults(data.messages || []);
      if (data.failedMailboxes > 0) setMessage(`${data.failedMailboxes} mailbox gagal diperiksa. Hasil yang tampil mungkin belum lengkap.`);
      else if (!data.messages?.length) setMessage("Tidak ada email yang cocok.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Pencarian gagal."); }
    finally { setSearching(false); }
  }

  function hideResult(mail: Mail) {
    setResults((current) => current.filter((item) => !(item.mailboxId === mail.mailboxId && item.id === mail.id)));
    if (selected?.id === mail.id) setSelected(null);
  }

  const sortedResults = [...results].sort((a, b) => {
    if (sortOrder === "oldest") return a.receivedAt.localeCompare(b.receivedAt);
    if (sortOrder === "sender") return a.sender.localeCompare(b.sender, "id");
    if (sortOrder === "subject") return a.subject.localeCompare(b.subject, "id");
    return b.receivedAt.localeCompare(a.receivedAt);
  });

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

  return <section className="admin-mailboxes">
    <div className="admin-section-heading"><div><p className="eyebrow">MAILBOX TERHUBUNG</p><h2>Akun Outlook</h2></div><div className="detail-actions"><a className="connect-button" href="/api/microsoft/connect">＋ Hubungkan Outlook</a><button type="button" className="back-button" onClick={() => void signOut()}>Keluar</button></div></div>
    <p className="muted">Mailbox yang dihubungkan tersimpan secara privat. Aktifkan akses Guest hanya untuk mailbox yang memang ingin dibagikan.</p>
    {message && <p className="form-error" role="status">{message}</p>}
    <div className="admin-result-toolbar">
      <div><strong>Random Outlook</strong><p className="muted">{usedRandomIds.length} dari {mailboxes.filter((box) => box.connection_status === "connected").length} akun aktif sudah terpilih pada putaran ini.</p></div>
      <div className="detail-actions">
        <button type="button" className="connect-button" onClick={pickRandomMailbox} disabled={busy || mailboxes.every((box) => box.connection_status !== "connected") || usedRandomIds.length >= mailboxes.filter((box) => box.connection_status === "connected").length}>🎲 Random</button>
        <button type="button" className="back-button" onClick={resetRandomMailbox} disabled={usedRandomIds.length === 0 && !randomMailbox}>Reset undian</button>
      </div>
    </div>
    {randomMailbox && <article className="mailbox-item" aria-live="polite">
      <div className="mailbox-avatar">M</div><div className="mailbox-details"><strong>Hasil random: {randomMailbox.display_name || randomMailbox.email}</strong><span>{randomMailbox.email}</span><small>Akun ini tidak akan terpilih lagi sampai undian direset.</small></div>
      <button className="copy-button" onClick={() => void copy(randomMailbox.email, "Alamat email")}>Salin alamat</button>
    </article>}
    {busy ? <p className="muted">Memuat akun...</p> : mailboxes.length === 0 ? <div className="empty-mailboxes"><strong>Belum ada Outlook terhubung</strong><span>Hubungkan akun Microsoft untuk mulai mengelola email bersama.</span></div> :
      <div className="mailbox-list">{mailboxes.map((box) => <article className="mailbox-item" key={box.id}>
        <div className="mailbox-avatar">M</div><div className="mailbox-details"><strong>{box.display_name || box.email}</strong><span>{box.email}</span><small>{box.connection_status !== "connected" ? "Data lama · perlu hubungkan ulang Outlook" : box.is_shared ? "Dapat dicari Guest" : "Privat · hanya Admin"}</small></div>
        <button className="copy-button" onClick={() => void copy(box.email, "Alamat email")}>Salin alamat</button>
        <button className={box.is_shared ? "share-toggle enabled" : "share-toggle"} onClick={() => void toggle(box)} disabled={box.connection_status !== "connected"}>{box.connection_status !== "connected" ? "Hubungkan ulang" : box.is_shared ? "Matikan Guest" : "Bagikan ke Guest"}</button>
        <button className="remove-mailbox" onClick={() => void remove(box)} aria-label={`Putuskan ${box.email}`}>×</button>
      </article>)}</div>}
    <div className="admin-inbox">
      <div className="admin-section-heading"><div><p className="eyebrow">PESAN OUTLOOK</p><h2>Cari dan baca email</h2></div></div>
      <form className="admin-search-form" onSubmit={search}><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari subjek, alamat, atau kode..." /><button disabled={searching}>{searching ? "Mencari..." : "Cari email"}</button></form>
      {results.length > 0 && <>
        <div className="admin-result-toolbar"><span className="muted">{results.length} hasil ditemukan</span><label>Urutkan <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="sender">Pengirim A–Z</option><option value="subject">Subjek A–Z</option></select></label></div>
        <div className="mailbox-list">{sortedResults.map((mail) => <article className="admin-email-row" key={mail.mailboxId + mail.id}>
          <button className="email-result" onClick={() => void openMessage(mail)}>
            <span className="email-result-top"><strong>{mail.subject}</strong><time>{new Date(mail.receivedAt).toLocaleString("id-ID")}</time></span>
            <span className="email-sender">{mail.senderName ? mail.senderName + " · " : ""}{mail.sender}</span><span className="email-preview">{mail.preview}</span><span className="email-mailbox">Mailbox: {mail.mailboxEmail}</span>
          </button>
          <button className="remove-mailbox" type="button" aria-label={`Hilangkan ${mail.subject} dari daftar`} title="Hilangkan dari daftar Admin" onClick={() => hideResult(mail)}>×</button>
        </article>)}</div>
      </>}
      {opening && <p className="muted">Membuka email...</p>}
      {selected && <article className="email-detail">
        <div className="detail-actions"><button className="back-button" onClick={() => setSelected(null)}>← Kembali</button><button className="copy-button" onClick={() => void copy(selected.body, "Isi email")}>Salin isi email</button></div>
        <h2>{selected.subject}</h2><p className="detail-line"><b>Dari:</b> {selected.senderName} &lt;{selected.sender}&gt;</p>
        <p className="detail-line"><b>Kepada:</b> {selected.to.join(", ") || "—"}</p>
        {selected.cc.length > 0 && <p className="detail-line"><b>CC:</b> {selected.cc.join(", ")}</p>}
        <p className="detail-line"><b>Mailbox:</b> {selected.mailboxEmail} <button className="inline-copy" onClick={() => void copy(selected.mailboxEmail, "Alamat mailbox")}>Salin alamat</button></p>
        <p className="detail-line"><b>Tanggal:</b> {new Date(selected.receivedAt).toLocaleString("id-ID")}</p>
        <div className="email-body">{selected.body || "(Email tidak memiliki isi teks.)"}</div>
      </article>}
    </div>
  </section>;
}
