"use client";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type Message = { id: string; subject?: string; from?: { emailAddress?: { name?: string; address?: string } }; receivedDateTime?: string; bodyPreview?: string; isRead?: boolean };
type Account = { connected: boolean; email?: string | null; name?: string | null };
const folders = [{ label: "Inbox", id: "inbox" }, { label: "Sent", id: "sentitems" }, { label: "Draft", id: "drafts" }, { label: "Archive", id: "archive" }];

export default function Home() {
  const [account, setAccount] = useState<Account>({ connected: false });
  const [messages, setMessages] = useState<Message[]>([]);
  const [folder, setFolder] = useState("inbox");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [composeOpen, setComposeOpen] = useState(false);
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const loadAccount = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      const data = await response.json();
      setAccount(data);
      if (data.connected) {
        setLoading(true);
        const mailResponse = await fetch(`/api/mail?folder=${folder}`, { cache: "no-store" });
        const mailData = await mailResponse.json();
        if (!mailResponse.ok) throw new Error(mailData.error || "Tidak bisa mengambil email.");
        setMessages(mailData.messages || []);
        setError("");
      } else {
        setMessages([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }, [folder]);

  useEffect(() => { void loadAccount(); }, [loadAccount]);

  const filtered = useMemo(() => messages.filter((message) => {
    const haystack = [message.subject, message.from?.emailAddress?.name, message.from?.emailAddress?.address, message.bodyPreview].join(" ").toLowerCase();
    return haystack.includes(query.toLowerCase());
  }), [messages, query]);

  async function sendMail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSending(true); setError("");
    try {
      const response = await fetch("/api/mail/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to, subject, body }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Email gagal dikirim.");
      setComposeOpen(false); setTo(""); setSubject(""); setBody("");
      if (folder === "sentitems") await loadAccount();
    } catch (e) { setError(e instanceof Error ? e.message : "Email gagal dikirim."); }
    finally { setSending(false); }
  }

  async function disconnect() {
    await fetch("/api/auth/logout", { method: "POST" });
    setAccount({ connected: false });
    setMessages([]);
  }

  const unread = messages.filter((message) => !message.isRead).length;
  return (
    <main className="shell" id="dashboard"><div className="wrap">
      <header className="topbar">
        <div className="brand"><div className="logo">✉</div><div><h1>Outlook Mail Manager</h1><p>Manage your mail, all in one place</p></div></div>
        <div className="status"><i className="dot" style={{background:account.connected ? "#37d99a" : "#f4b84a"}}/> {account.connected ? "Connected" : "Not connected"}</div>
      </header>
      <section className="hero"><div><div className="eyebrow">MAIL CONTROL CENTER</div><h2>{account.connected ? `Welcome, ${account.name || "back"} 👋` : "Welcome back 👋"}</h2><p>{account.connected ? account.email : "Kelola akun Outlook dan email kamu dengan lebih mudah."}</p></div>
        {account.connected ? <button className="primary" onClick={disconnect}>Disconnect</button> : <a className="primary" href="/api/auth/login">＋ &nbsp; Connect Outlook</a>}
      </section>
      <section className="stats">
        <div className="stat"><div className="stat-head"><span>Connected Account</span><span>◉</span></div><strong>{account.connected ? "1" : "0"}</strong><small>{account.connected ? "Microsoft account" : "No account connected"}</small></div>
        <div className="stat"><div className="stat-head"><span>Messages</span><span>✉</span></div><strong>{messages.length}</strong><small>Loaded from selected folder</small></div>
        <div className="stat"><div className="stat-head"><span>Unread</span><span>●</span></div><strong>{unread}</strong><small>In current folder</small></div>
      </section>
      <section className="panel"><div className="panel-head"><h3>⚡ Connected mailbox</h3><span>QUICK ACCESS</span></div><div className="random"><div><div className="random-label">CONNECTED MAILBOX</div><div className="random-address">{account.connected ? account.email : "Connect an Outlook account first"}</div></div><button className="copy" onClick={() => void loadAccount()} disabled={!account.connected}>↻ Refresh</button></div></section>
      {account.connected && <div style={{display:"flex",justifyContent:"flex-end",margin:"18px 0"}}><button className="primary" onClick={() => setComposeOpen(!composeOpen)}>＋ New email</button></div>}
      {composeOpen && <form id="compose" className="panel" onSubmit={sendMail} style={{display:"grid",gap:12}}><div className="panel-head"><h3>Compose email</h3><span>MICROSOFT OUTLOOK</span></div><input className="search" style={{width:"100%"}} type="email" required placeholder="Recipient email" value={to} onChange={(e) => setTo(e.target.value)}/><input className="search" style={{width:"100%"}} required placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}/><textarea className="search" style={{width:"100%",minHeight:110,resize:"vertical"}} required placeholder="Write your message..." value={body} onChange={(e) => setBody(e.target.value)}/><div style={{display:"flex",justifyContent:"flex-end",gap:8}}><button className="tab" type="button" onClick={() => setComposeOpen(false)}>Cancel</button><button className="primary" disabled={sending}>{sending ? "Sending…" : "Send email"}</button></div></form>}
      <div className="toolbar"><div className="tabs">{folders.map((item) => <button key={item.id} className={folder === item.id ? "tab active" : "tab"} onClick={() => setFolder(item.id)}>{item.label}</button>)}</div><input className="search" placeholder="⌕  Search emails..." value={query} onChange={(e) => setQuery(e.target.value)}/></div>
      <section className="panel" id="mailbox"><div className="panel-head"><h3>{folders.find((item) => item.id === folder)?.label}</h3><span>{loading ? "LOADING…" : `${filtered.length} MESSAGES`}</span></div>
        {error && <p style={{color:"#ff9b9b",fontSize:13}}>{error}</p>}
        {!account.connected ? <div className="empty"><div className="empty-icon">✉</div><h3>Connect your Outlook account</h3><p>Login menggunakan Microsoft untuk membaca email melalui Microsoft Graph. Akun dan token disimpan dalam sesi terenkripsi.</p></div>
        : loading ? <div className="empty"><h3>Loading emails…</h3><p>Sedang mengambil email dari Microsoft Outlook.</p></div>
        : filtered.length === 0 ? <div className="empty"><div className="empty-icon">✉</div><h3>No emails found</h3><p>Folder ini kosong atau tidak ada email yang cocok dengan pencarian.</p></div>
        : <div style={{display:"grid",gap:10}}>{filtered.map((message) => <article key={message.id} style={{padding:"14px 15px",border:"1px solid #202d42",borderRadius:13,background:message.isRead ? "#0c1522" : "#12233a"}}>
          <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center"}}><strong style={{fontSize:13}}>{message.from?.emailAddress?.name || message.from?.emailAddress?.address || "Unknown sender"}</strong><span style={{fontSize:10,color:"#8290a7",whiteSpace:"nowrap"}}>{message.receivedDateTime ? new Date(message.receivedDateTime).toLocaleString("id-ID") : ""}</span></div>
          <div style={{fontSize:13,fontWeight:700,marginTop:7}}>{message.subject || "(No subject)"}</div><p style={{fontSize:12,color:"#8290a7",margin:"6px 0 0",lineHeight:1.5}}>{message.bodyPreview || "No preview available"}</p>
        </article>)}</div>}
      </section>
      <p className="note">Outlook Mail Manager · Microsoft Graph API</p>
    </div>
    <nav className="bottom">
      <button className={activeNav === "Dashboard" ? "navitem active" : "navitem"} onClick={() => { setActiveNav("Dashboard"); document.getElementById("dashboard")?.scrollIntoView({ behavior: "smooth" }); }}><b>⌂</b>Dashboard</button>
      <button className={activeNav === "Email" ? "navitem active" : "navitem"} onClick={() => { setActiveNav("Email"); document.getElementById("mailbox")?.scrollIntoView({ behavior: "smooth" }); }}><b>✉</b>Email</button>
      <button className={activeNav === "Compose" ? "navitem active" : "navitem"} onClick={() => { setActiveNav("Compose"); setComposeOpen(true); window.setTimeout(() => document.getElementById("compose")?.scrollIntoView({ behavior: "smooth" }), 0); }}><b>＋</b>Compose</button>
    </nav>
    </main>
  );
}
