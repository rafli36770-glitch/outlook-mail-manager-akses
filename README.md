# Mail Akses

Aplikasi web mobile-first untuk mengelola akses email Outlook dengan peran admin dan guest.

## Stack
- Next.js 15 (App Router) + TypeScript
- Neon Postgres
- Microsoft identity platform / MSAL
- Vercel deployment

## Environment
Salin `.env.example` ke `.env.local` untuk pengembangan lokal. Isi rahasia hanya melalui environment variables; jangan commit file rahasia.

## Status
Fondasi UI dan konfigurasi project. Autentikasi, integrasi Outlook, database access layer, dan kontrol admin/guest akan ditambahkan bertahap.
