"use client";
import { useMemo, useState } from "react";

const folders = ["Inbox", "Sent", "Draft", "Archive"];
export default function Home() {
  const [folder, setFolder] = useState("Inbox");
  const [query, setQuery] = useState("");
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [copied, setCopied] = useState(false);
  const visibleFolders = useMemo(() => folders.filter((item) => item.toLowerCase().includes(query.toLowerCase())), [query]);
  async function copyAddress() {
    try { await navigator.clipboard.writeText("Belum ada email terhubung"); setCopied(true); window.setTimeout(() => setCopied(false), 1600); } catch { setCopied(false); }
  }
  return (
    <main className="shell"><div className="wrap">
      <header className="topbar">
        <div className="brand"><div className="logo">✉</div><div><h1>Outlook Mail Manager</h1><p>Manage your mail, all in one place</p></div></div>
        <div className="status"><i className="dot"/> Belum terhubung</div>
      </header>
      <section className="hero"><div><div className="eyebrow">MAIL CONTROL CENTER</div><h2>Welcome back 👋</h2><p>Kelola akun Outlook dan email kamu dengan lebih mudah.</p></div><button className="primary" onClick={() => alert("Login Microsoft belum aktif. Konfigurasi OAuth Microsoft perlu dipasang terlebih dahulu.")}>＋ &nbsp; Connect Outlook</button></section>
      <section className="stats">
        <div className="stat"><div className="stat-head"><span>Total Accounts</span><span>◉</span></div><strong>0</strong><small>Akun terhubung</small></div>
        <div className="stat"><div className="stat-head"><span>Total Emails</span><span>✉</span></div><strong>0</strong><small>Email tersinkron</small></div>
        <div className="stat"><div className="stat-head"><span>Unread</span><span>●</span></div><strong>0</strong><small>Belum dibaca</small></div>
      </section>
      <section className="panel"><div className="panel-head"><h3>⚡ Random Email</h3><span>QUICK ACCESS</span></div><div className="random"><div><div className="random-label">EMAIL ADDRESS</div><div className="random-address">Connect an Outlook account first</div></div><button className="copy" onClick={copyAddress}>{copied ? "Copied!" : "⧉ Copy"}</button></div></section>
      <div className="toolbar"><div className="tabs">{folders.map((item) => <button key={item} className={folder === item ? "tab active" : "tab"} onClick={() => setFolder(item)}>{item}</button>)}</div><input className="search" placeholder="⌕  Search folders..." value={query} onChange={(e) => setQuery(e.target.value)}/></div>
      <section className="panel"><div className="panel-head"><h3>{folder}</h3><span>{visibleFolders.includes(folder) ? "0 MESSAGES" : "FILTERED"}</span></div><div className="empty"><div className="empty-icon">✉</div><h3>{query && !visibleFolders.includes(folder) ? "Folder tidak ditemukan" : "Belum ada email"}</h3><p>{query && !visibleFolders.includes(folder) ? "Coba kata pencarian lain." : "Hubungkan akun Microsoft Outlook untuk mulai melihat dan mengelola email kamu di sini."}</p></div></section>
      <p className="note">Outlook Mail Manager · Secure Microsoft account connection</p>
    </div>
    <nav className="bottom">{[["Dashboard","⌂"],["Email","✉"],["Search Accounts","⌕"]].map(([name, icon]) => <button key={name} className={activeNav === name ? "navitem active" : "navitem"} onClick={() => setActiveNav(name)}><b>{icon}</b>{name}</button>)}</nav>
    </main>
  );
}
