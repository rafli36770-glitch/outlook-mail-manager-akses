import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-session";
import AdminMailboxes from "@/components/admin-mailboxes";

export default async function DashboardPage() {
  const session = await getAdminSession();
  if (!session) redirect("/auth/sign-in");
  return <main className="dashboard-shell">
    <header className="topbar"><a className="brand" href="/">MAIL<span>AKSES</span></a><span className="user-chip">{session.user.email}</span></header>
    <section className="welcome"><p className="eyebrow">DASHBOARD ADMIN</p><h1>Kelola akses Outlook</h1><p className="muted">Hubungkan mailbox Microsoft dan tentukan mailbox mana yang boleh dicari Guest.</p></section>
    <AdminMailboxes />
    <form action="/api/auth/sign-out" method="post"><button className="secondary" formAction="/api/auth/sign-out">Keluar</button></form>
  </main>;
}
