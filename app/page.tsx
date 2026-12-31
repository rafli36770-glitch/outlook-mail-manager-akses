const features = [
  { number: "01", title: "Admin", description: "Hubungkan dan kelola akun Outlook yang kamu miliki atau berwenang kelola." },
  { number: "02", title: "Guest", description: "Cari email yang dibagikan kepadamu tanpa melihat daftar inbox sebelum pencarian." },
  { number: "03", title: "Kontrol akses", description: "Akses tamu dapat dibatasi dan dicabut oleh admin." },
];

export default function Home() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Mail Akses beranda">
          <span className="brand-mark">M</span>
          <span>mail<span className="brand-light">akses</span></span>
        </a>
        <span className="status"><i /> Workspace baru</span>
      </header>

      <section className="hero">
        <div className="eyebrow"><span /> OUTLOOK WORKSPACE</div>
        <h1>Satu tempat untuk<br /><em>akses email bersama.</em></h1>
        <p className="intro">Kelola akun Outlook dari satu dashboard. Admin mengatur akun dan izin, guest mencari email yang memang dibagikan untuk mereka.</p>
        <div className="hero-actions">
          <a className="primary-action" href="/auth/sign-in">Masuk sebagai admin →</a>
        </div>
      </section>

      <section className="feature-grid" aria-label="Fitur utama">
        {features.map((feature) => (
          <article className="feature-card" key={feature.number}>
            <span className="feature-number">{feature.number}</span>
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
          </article>
        ))}
      </section>

      <footer>
        <span>MAIL AKSES</span>
        <span>Admin-controlled · Outlook</span>
      </footer>
    </main>
  );
}
