"use client";

import { useMemo, useState } from "react";
import { Activity, ArrowDownUp, Check, ChevronDown, ChevronRight, CircleHelp, Copy, Inbox, LayoutDashboard, Link2, LogOut, Mail, Menu, Search, Settings, Shuffle, Unplug, Users, X } from "lucide-react";

type Account = { id: number; email: string; status: "available" | "used" | "offline" };\ntype EmailMessage = { id: string; sender: string; subject: string; received: string; body: string };\nconst demoMessage: EmailMessage = { id: "demo-1", sender: "no-reply@example.test", subject: "Contoh email verifikasi (DEMO)", received: "Data contoh", body: "Ini hanya contoh isi email. Kode contoh: DEMO-123456. Bukan kode OTP asli dan tidak dapat digunakan untuk login." };
const initialAccounts: Account[] = [
  { id: 1, email: "mailbox-01@outlook.com", status: "available" },
  { id: 2, email: "mailbox-02@outlook.com", status: "available" },
  { id: 3, email: "mailbox-03@outlook.com", status: "used" },
  { id: 4, email: "mailbox-04@outlook.com", status: "offline" },
];
const labels = { available: "Belum dipakai", used: "Sudah dipakai", offline: "Terputus" };

export default function Home() {
  const [role, setRole] = useState<"admin" | "guest">("admin");
  const [filter, setFilter] = useState<"all" | Account["status"]>("all");
  const [accounts, setAccounts] = useState(initialAccounts);
  const [selected, setSelected] = useState<number | null>(1);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("Mode pratinjau — data akun dan email masih contoh.");
  const [mobileNav, setMobileNav] = useState(false);
  const [searched, setSearched] = useState(false);\n  const [openedMessage, setOpenedMessage] = useState(false);

  const visibleAccounts = useMemo(() => accounts.filter(a => filter === "all" || a.status === filter), [accounts, filter]);
  const picked = accounts.find(a => a.id === selected);

  function randomAccount() {
    const pool = accounts.filter(a => a.status === "available");
    if (!pool.length) { setNotice("Tidak ada mailbox tersedia."); return; }
    const next = pool[Math.floor(Math.random() * pool.length)];
    setSelected(next.id);
    setNotice("Mailbox contoh dipilih: " + next.email);
  }

  async function copyMail(value: string, label: string) {\n    try { await navigator.clipboard.writeText(value); setNotice(label + " berhasil disalin."); }\n    catch { setNotice("Gagal menyalin. Periksa izin clipboard browser."); }\n  }\n\n  function connectDemo() {
    setNotice("Tampilan koneksi siap. Integrasi Microsoft OAuth belum diaktifkan.");
  }

  function disconnectDemo() {
    setNotice("Belum ada koneksi Microsoft aktif untuk diputuskan.");
  }

  return (
    <main className="shell">
      <aside className={mobileNav ? "sidebar open" : "sidebar"}>
        <div className="brand"><div className="brandIcon"><Mail size={25}/></div><div><b>Mail Akses</b><span>Outlook Manager</span></div><button className="iconButton closeNav" onClick={() => setMobileNav(false)} aria-label="Tutup menu"><X size={18}/></button></div>
        <div className="navLabel">MENU UTAMA</div>
        <button className={role === "admin" ? "navItem active" : "navItem"} onClick={() => setRole("admin")}><LayoutDashboard size={18}/> Admin Dashboard</button>
        <button className={role === "guest" ? "navItem active" : "navItem"} onClick={() => setRole("guest")}><Search size={18}/> Guest Search</button>
        <div className="sidebarBottom"><span className="liveDot"/><div><b>Mode pratinjau</b><small>Integrasi belum aktif</small></div></div>
      </aside>

      <section className="mainArea">
        <header className="topbar">
          <button className="iconButton mobileMenu" onClick={() => setMobileNav(!mobileNav)} aria-label="Buka menu"><Menu size={20}/></button>
          <div><div className="eyebrow">MAIL AKSES / {role === "admin" ? "ADMIN" : "GUEST"}</div><h1>{role === "admin" ? "Dashboard" : "Cek Inbox"}</h1><p>{role === "admin" ? "Kelola mailbox Outlook dari satu tempat." : "Cari pesan dari mailbox yang dibagikan admin."}</p></div>
          <div className="topActions"><span className="statusPill"><span className="liveDot"/> Pratinjau</span><button className="avatar">A</button></div>
        </header>

        {role === "admin" ? (
          <div className="contentGrid">
            <section className="leftColumn">
              <div className="statsCard"><div className="statIcon"><Mail size={25}/></div><div><span>MAILBOX TERDAFTAR</span><strong>{accounts.length} <small>akun contoh</small></strong></div><div className="statDivider"/><div className="statMeta"><span>TERSEDIA</span><b>{accounts.filter(a=>a.status==="available").length}</b></div></div>
              <div className="card connectionCard"><div className="cardHeading"><div><span className="eyebrow">KONEKSI MICROSOFT</span><h2>Kelola Outlook</h2></div><span className="softTag">Belum terhubung</span></div><p>Hubungkan akun Microsoft yang memang Anda miliki atau berwenang kelola.</p><div className="buttonRow"><button className="primaryButton" onClick={connectDemo}><Link2 size={17}/> Hubungkan Outlook</button><button className="dangerButton" onClick={disconnectDemo}><Unplug size={17}/> Putuskan</button></div></div>
              <div className="card randomCard"><div className="cardHeading"><div><span className="eyebrow">PEMILIHAN MAILBOX</span><h2>Ambil Akun Random</h2></div><div className="roundIcon"><Shuffle size={19}/></div></div><p>Memilih satu mailbox contoh yang berstatus tersedia.</p><button className="primaryButton fullButton" onClick={randomAccount}><Shuffle size={17}/> Ambil Akun Random</button>{picked && <div className="selectedBox"><span>Terpilih</span><b>{picked.email}</b><button className="copyButton" onClick={() => copyMail(picked.email, "Alamat mail")}><Copy size={14}/> Salin Mail</button></div>}</div>
              <div className="card accountCard"><div className="cardHeading"><div><span className="eyebrow">MAILBOX</span><h2>Daftar Akun</h2></div><span className="countTag">{visibleAccounts.length} akun</span></div><div className="filterRow">{(["all","available","used","offline"] as const).map(f=><button key={f} className={filter===f?"filterChip selected":"filterChip"} onClick={()=>setFilter(f)}>{f==="all"?"Semua":f==="available"?"Belum dipakai":f==="used"?"Sudah dipakai":"Terputus"}</button>)}</div><div className="accountList">{visibleAccounts.map(a=><button key={a.id} className={selected===a.id?"accountRow chosen":"accountRow"} onClick={()=>setSelected(a.id)}><span className="mailAvatar"><Mail size={17}/></span><span className="accountText"><b>{a.email}</b><small>{labels[a.status]}</small></span><span className={"stateDot "+a.status}/><ChevronRight size={17}/></button>)}</div></div>
            </section>
            <section className="card inboxCard"><div className="inboxHeader"><div className="inboxTitle"><div className="roundIcon"><Inbox size={20}/></div><div><h2>Inbox</h2><span>{picked?.email ?? "Pilih mailbox"}</span></div></div><button className="iconButton" title="Segarkan contoh inbox"><Activity size={18}/></button></div><div className="notice"><CircleHelp size={17}/><span>{notice}</span></div><div className="messageList"><div className="demoLabel">CONTOH TAMPILAN — BUKAN EMAIL ASLI</div><article className="messageCard"><div className="messageMeta"><div><b>{demoMessage.subject}</b><small>Dari: {demoMessage.sender} · {demoMessage.received}</small></div><button className="copyButton" onClick={() => copyMail(demoMessage.sender, "Alamat pengirim")}><Copy size={14}/> Salin Mail</button></div><p>{demoMessage.body}</p><button className="copyButton" onClick={() => copyMail(demoMessage.body, "Isi email")}><Copy size={14}/> Salin Isi Email</button></article><p className="integrationHint">Email asli akan tampil di sini setelah Microsoft Graph terhubung.</p></div></section>
          </div>
        ) : (
          <section className="guestPanel">
            <div className="guestIntro"><div className="guestIcon"><Mail size={30}/></div><h2>Temukan email Anda</h2><p>Masukkan alamat email, pengirim, atau kata kunci.</p></div>
            <form className="searchForm" onSubmit={e=>{e.preventDefault();setSearched(Boolean(query.trim()));setNotice("Pencarian demo saja — Microsoft Graph belum terhubung.");}}><div className="searchInput"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cari email, pengirim, atau kata kunci..."/></div><button className="primaryButton" type="submit"><Search size={17}/> Cari</button></form>
            {searched ? <div className="messageList"><div className="demoLabel">CONTOH HASIL — BUKAN EMAIL ASLI</div><article className="messageCard"><div className="messageMeta"><div><b>{demoMessage.subject}</b><small>Dari: {demoMessage.sender} · {demoMessage.received}</small></div></div><p>{demoMessage.body}</p><button className="copyButton" onClick={() => copyMail(demoMessage.body, "Isi email")}><Copy size={14}/> Salin Isi Email</button></article><p className="integrationHint">Saat integrasi aktif, hasil pencarian akan menampilkan email asli yang cocok.</p></div> : <div className="guestEmpty"><Inbox size={36}/><h3>Inbox akan muncul di sini</h3><p>Lakukan pencarian untuk menampilkan pesan yang cocok.</p></div>}
          </section>
        )}
        <footer className="footerNote"><span className="liveDot"/> {notice}</footer>
      </section>
    </main>
  );
}