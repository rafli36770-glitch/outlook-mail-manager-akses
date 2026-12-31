import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import AdminInbox from "@/components/admin-inbox";

export default async function DashboardPage() {
  const session = await getAdminSession();
  if (!session) redirect("/auth/sign-in");
  return <main className="dashboard-shell">
    <header className="topbar"><a className="brand" href="/">MAIL<span>AKSES</span></a><div className="detail-actions"><a className="back-button" href="/dashboard/mailboxes">Daftar Email</a><span className="user-chip">{session.user.email}</span></div></header>
    <section className="welcome"><p className="eyebrow">DASHBOARD ADMIN</p><h1>Inbox Outlook</h1><p className="muted">Cari dan baca pesan dari seluruh akun Outlook yang terhubung.</p></section>
    <AdminInbox />
  </main>;
}
