import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mail Akses — Outlook Manager",
  description: "Pengelolaan mailbox Outlook dengan akses Admin dan Guest.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}