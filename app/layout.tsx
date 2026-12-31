import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mail Akses",
  description: "Pusat akses email Outlook untuk admin dan tamu yang diizinkan.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
