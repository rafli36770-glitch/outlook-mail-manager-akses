import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Outlook Mail Manager",
  description: "Manage Outlook mail accounts in one place.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
