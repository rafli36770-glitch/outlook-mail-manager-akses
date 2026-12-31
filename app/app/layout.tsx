
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Outlook Mail Manager",
  description: "Admin and Guest Mail Manager",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
