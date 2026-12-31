"use client";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Activity, Check, ChevronRight, CircleHelp, Copy, Inbox, LayoutDashboard, Link2, LogOut, Mail, Menu, Search, Shuffle, Unplug, Users, X } from "lucide-react";

type Account = { id: string; email: string; displayName: string; status: string; lastSyncedAt?: string; otpReceived?: boolean };
type Message = { id: string; accountId?: string; sender: string; senderName?: string; subject: string; received: string; body: string; contentType?: string };
const fmtDate = (value: string) => value ? new Date(value).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "—";

export default function Home() {
  const [role, setRole] = useState<"admin" | "guest">("guest");
  const [authenticated, setAuthenticated] = useState(false);
  const [guestAuthorized, setGuestAuthorized] = useState(false);
  const [guestCode, setGuestCode] = useState("");
  const [guestError, setGuestError] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "available" | "used" | "offline">("all");
  const [messages, setMessages] = useState<Message[]>([]);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [openMessage, setOpenMessage] = useState<string | null>(null);

  const picked = accounts.find(a => a.id === selected);
  const connectedCount = useMemo(() => accounts.filter(a => a.status === "CONNECTED").length, [accounts]);
  const visibleAccounts = useMemo(() => accounts.filter(a => filter === "all" || (filter === "available" && a.status === "CONNECTED" && !a.otpReceived) || (filter === "used" && a.status === "CONNECTED" && a.otpReceived) || (filter === "offline" && a.status !== "CONNECTED")), [accounts, filter]);

  useEffect(() => {
    fetch("/api/admin/session").then(r => r.json()).then(d => {
      setAuthenticated(Boolean(d.authenticated));
      if (d.authenticated) loadAccounts();
    }).catch(() => {}).finally(() => setCheckingSession(false));
  }, []);

  async function loadAccounts() {
    const response = await fetch("/api/admin/accounts", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) { setNotice(data.error || "Gagal memuat mailbox."); return; }
    setAccounts(data.accounts || []);
    setSelected(current => current && data.accounts.some((a: Account) => a.id === current) ? current : data.accounts[0]?.id || null);
  }
  async function loadInbox(accountId: string) {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/inbox?accountId=" + encodeURIComponent(accountId), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gagal mengambil inbox.");
      setMessages(data.messages || []);
    } catch (e) { setMessages([]); setNotice(e instanceof Error ? e.message : "Gagal mengambil inbox."); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (authenticated && role === "admin" && selected) loadInbox(selected); else setMessages([]); }, [authenticated, role, selected]);

  async function guestAccess(e: FormEvent) {
    e.preventDefault(); setGuestError("");
    const response = await fetch("/api/guest/access", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accessCode: guestCode }) });
    const data = await response.json();
    if (!response.ok) { setGuestError(data.error || "Kode akses gagal."); return; }
    setGuestAuthorized(true); setGuestCode(""); setNotice("Akses tim berhasil.");
  }
  async function login(e: FormEvent) {
    e.preventDefault(); setLoginError("");
    const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
    const data = await response.json();
    if (!response.ok) { setLoginError(data.error || "Login gagal."); return; }
    setAuthenticated(true); setPassword(""); setNotice("Login admin berhasil."); await loadAccounts();
  }
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false); setAccounts([]); setMessages([]); setSelected(null); setRole("guest");
  }
  async function copy(value: string, label: string) {
    try { await navigator.clipboard.writeText(value); setNotice(label + " berhasil disalin."); }
    catch { setNotice("Gagal menyalin. Pastikan browser mengizinkan clipboard."); }
  }
  async function search(e: FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) { setNotice("Masukkan minimal 2 karakter untuk mencari."); return; }
    setLoading(true); setSearched(true); setOpenMessage(null);
    try {
      const response = await fetch("/api/mail/search?q=" + encodeURIComponent(query.trim()), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Pencarian gagal.");
      setMessages(data.messages || []);
      setNotice((data.messages || []).length ? "Pencarian selesai." : "Tidak ada email yang cocok.");
    } catch (e) { setMessages([]); setNotice(e instanceof Error ? e.message : "Pencarian gagal."); }
    finally { setLoading(false); }
  }
  async function connect() { window.location.href = "/api/admin/connect"; }
  async function disconnect(id: string) {
    if (!confirm("Putuskan dan hapus koneksi mailbox ini?")) return;
    const response = await fetch("/api/admin/accounts/" + encodeURIComponent(id), { method: "DELETE" });
    if (response.ok) { setNotice("Mailbox berhasil dihapus dari aplikasi."); await loadAccounts(); }
    else setNotice("Gagal memutus mailbox.");
  }
  function randomAccount() {
    const pool = accounts.filter(a => a.status === "CONNECTED" && !a.otpReceived);
    if (!pool.length) { setNotice("Belum ada mailbox Outlook yang terhubung."); return; }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setSelected(chosen.id); setNotice("Mailbox dipilih secara acak.");
  }

  return <main className="shell">
    <aside className={mobileNav ? "sidebar open" : "sidebar"}>
      <div className="brand"><div className="brandIcon"><Mail size={25}/></div><div><b>Mail Akses</b><span>Outlook Manager</span></div><button className="iconButton closeNav" onClick={() => setMobileNav(false)} aria-label="Tutup menu"><X size={18}/></button></div>
      <div className="navLabel">MENU UTAMA</div>
      <button className={role === "admin" ? "navItem active" : "navItem"} onClick={() => setRole("admin")}><LayoutDashboard size={18}/> Admin Dashboard</button>
      <button className={role === "guest" ? "navItem active" : "navItem"} onClick={() => setRole("guest")}><Search size={18}/> Guest Search</button>
      <div className="sidebarBottom"><span className="liveDot"/><div><b>{authenticated ? "Admin aktif" : "Akses mailbox"}</b><small>{authenticated ? connectedCount + " mailbox terhubung" : "Pencarian email tim"}</small></div></div>
    </aside>
    <section className="mainArea">
      <header className="topbar"><button className="iconButton mobileMenu" onClick={() => setMobileNav(!mobileNav)} aria-label="Buka menu"><Menu size={20}/></button><div><div className="eyebrow">MAIL AKSES / {role.toUpperCase()}</div><h1>{role === "admin" ? "Dashboard" : "Cek Inbox"}</h1><p>{role === "admin" ? "Kelola mailbox Outlook dari satu tempat." : "Cari pesan dari mailbox yang dibagikan admin."}</p></div><div className="topActions">{authenticated && <button className="dangerButton" onClick={logout}><LogOut size={15}/> Keluar</button>}<span className="statusPill"><span className="liveDot"/> {authenticated ? "Terhubung" : "Mail Akses"}</span></div></header>
      {role === "admin" ? (!authenticated ? <section className="guestPanel adminLogin"><div className="guestIntro"><div className="guestIcon"><Users size={30}/></div><h2>Login Admin</h2><p>Masukkan password admin untuk mengelola mailbox.</p></div><form className="loginForm" onSubmit={login}><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password admin" autoComplete="current-password" required/><button className="primaryButton" disabled={checkingSession || !password}>Masuk</button>{loginError && <p className="errorText">{loginError}</p>}{checkingSession && <small>Memeriksa sesi…</small>}</form></section> :
        <div className="contentGrid">
          <section className="leftColumn">
            <div className="statsCard"><div className="statIcon"><Mail size={25}/></div><div><span>MAILBOX TERHUBUNG</span><strong>{connectedCount} <small>akun</small></strong></div><div className="statDivider"/><div className="statMeta"><span>STATUS</span><b>{connectedCount ? "Aktif" : "Kosong"}</b></div></div>
            <div className="card connectionCard"><div className="cardHeading"><div><span className="eyebrow">KONEKSI MICROSOFT</span><h2>Kelola Outlook</h2></div><span className="softTag">{connectedCount ? "Terhubung" : "Belum terhubung"}</span></div><p>Hubungkan akun Microsoft yang memang Anda miliki atau berwenang kelola.</p><div className="buttonRow"><button className="primaryButton" onClick={connect}><Link2 size={17}/> Hubungkan Outlook</button><button className="dangerButton" onClick={()=>loadAccounts()}><Activity size={17}/> Segarkan</button></div></div>
            <div className="card randomCard"><div className="cardHeading"><div><span className="eyebrow">PEMILIHAN MAILBOX</span><h2>Ambil Akun Random</h2></div><div className="roundIcon"><Shuffle size={19}/></div></div><p>Memilih mailbox terhubung yang belum terdeteksi menerima OTP.</p><button className="primaryButton fullButton" onClick={randomAccount}><Shuffle size={17}/> Ambil Akun Random</button>{picked && <div className="selectedBox"><span>Terpilih</span><b>{picked.email}</b><button className="copyButton" onClick={()=>copy(picked.email,"Alamat mail")}><Copy size={14}/> Salin Mail</button></div>}</div>
            <div className="card accountCard"><div className="cardHeading"><div><span className="eyebrow">MAILBOX</span><h2>Daftar Akun</h2></div><span className="countTag">{accounts.length} akun</span></div><div className="filterRow">{(["all","available","used","offline"] as const).map(f=><button key={f} className={filter===f?"filterChip selected":"filterChip"} onClick={()=>setFilter(f)}>{f==="all"?"Semua":f==="available"?"Belum OTP":f==="used"?"Sudah OTP":"Terputus"}</button>)}</div><div className="accountList">{visibleAccounts.map(a=><div key={a.id} className={selected===a.id?"accountRow chosen":"accountRow"}><button className="accountSelect" onClick={()=>setSelected(a.id)}><span className="mailAvatar"><Mail size={17}/></span><span className="accountText"><b>{a.email}</b><small>{a.status === "ERROR" ? "Perlu cek koneksi" : a.status !== "CONNECTED" ? "Terputus" : a.otpReceived ? "OTP terdeteksi" : "Belum ada OTP terdeteksi"}</small></span><span className={"stateDot " + (a.status !== "CONNECTED" ? "offline" : a.otpReceived ? "used" : "available")}/></button><button className="iconButton disconnectIcon" onClick={()=>disconnect(a.id)} title="Putuskan mailbox"><Unplug size={15}/></button></div>)}{!visibleAccounts.length && <div className="guestEmpty compact"><Inbox size={30}/><h3>Belum ada mailbox</h3><p>Hubungkan akun Outlook untuk mulai.</p></div>}</div></div>
          </section>
          <section className="card inboxCard"><div className="inboxHeader"><div className="inboxTitle"><div className="roundIcon"><Inbox size={20}/></div><div><h2>Inbox</h2><span>{picked?.email ?? "Pilih mailbox"}</span></div></div><button className="iconButton" onClick={()=>selected&&loadInbox(selected)} title="Segarkan inbox"><Activity size={18}/></button></div><div className="notice"><CircleHelp size={17}/><span>{notice || "Email dari mailbox terpilih."}</span></div>{loading ? <div className="guestEmpty"><span className="spinner"/><h3>Memuat email…</h3></div> : messages.length ? <div className="messageList">{messages.map(m=><article className="messageCard" key={m.id}><div className="messageMeta"><div><b>{m.subject}</b><small>Dari: {m.sender} · {fmtDate(m.received)}</small></div></div><p className={openMessage===m.id?"messageBody expanded":"messageBody"}>{openMessage===m.id?m.body:m.body.slice(0,220)+(m.body.length>220?"…":"")}</p><div className="messageActions"><button className="copyButton" onClick={()=>copy(m.body,"Isi email")}><Copy size={14}/> Salin Isi Email</button><button className="textButton" onClick={()=>setOpenMessage(openMessage===m.id?null:m.id)}>{openMessage===m.id?"Tutup":"Baca lengkap"}</button></div></article>)}</div> : <div className="guestEmpty"><Inbox size={36}/><h3>{picked ? "Belum ada email" : "Pilih mailbox"}</h3><p>{picked ? "Email di mailbox ini akan muncul di sini." : "Hubungkan dan pilih mailbox Outlook."}</p></div>}</section>
        </div>) : <section className="guestPanel">{!guestAuthorized ? <><div className="guestIntro"><div className="guestIcon"><Users size={30}/></div><h2>Akses Tim</h2><p>Masukkan kode akses yang diberikan admin. Tidak perlu login ke Outlook.</p></div><form className="loginForm" onSubmit={guestAccess}><input type="password" value={guestCode} onChange={e=>setGuestCode(e.target.value)} placeholder="Kode akses tim" required/><button className="primaryButton" disabled={!guestCode}>Lanjutkan</button>{guestError && <p className="errorText">{guestError}</p>}</form></> : <><div className="guestIntro"><div className="guestIcon"><Mail size={30}/></div><h2>Temukan email Anda</h2><p>Masukkan alamat email, pengirim, atau kata kunci.</p></div><form className="searchForm" onSubmit={search}><div className="searchInput"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari email, pengirim, atau kata kunci..."/></div><button className="primaryButton" type="submit" disabled={loading}><Search size={17}/> {loading?"Mencari…":"Cari"}</button></form>{searched ? messages.length ? <div className="messageList guestResults">{messages.map(m=><article className="messageCard" key={m.id}><div className="messageMeta"><div><b>{m.subject}</b><small>Dari: {m.sender} · {fmtDate(m.received)}</small></div></div><p className={openMessage===m.id?"messageBody expanded":"messageBody"}>{openMessage===m.id?m.body:m.body.slice(0,220)+(m.body.length>220?"…":"")}</p><div className="messageActions"><button className="copyButton" onClick={()=>copy(m.body,"Isi email")}><Copy size={14}/> Salin Isi Email</button><button className="textButton" onClick={()=>setOpenMessage(openMessage===m.id?null:m.id)}>{openMessage===m.id?"Tutup":"Baca lengkap"}</button></div></article>)}</div> : <div className="guestEmpty"><Inbox size={36}/><h3>Tidak ada email yang cocok</h3><p>Coba kata kunci atau alamat pengirim lain.</p></div> : <div className="guestEmpty"><Inbox size={36}/><h3>Inbox akan muncul di sini</h3><p>Lakukan pencarian untuk menampilkan pesan yang cocok.</p></div>}</>}</section>}
      <footer className="footerNote"><span className="liveDot"/> {notice || "Mail Akses"}</footer>
    </section>
  </main>;
}
