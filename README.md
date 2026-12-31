# Mail Akses

Aplikasi web mobile-first untuk mengelola akses email Outlook dengan peran Admin dan Guest.

## Stack
- Next.js App Router + TypeScript
- Neon Auth + Neon Postgres
- Microsoft identity platform OAuth 2.0 + Microsoft Graph
- Vercel

## Fitur
- Halaman Guest publik: mencari pesan dari mailbox yang secara eksplisit dibagikan Admin.
- Guest dapat membuka email dan menyalin isi email atau alamat mailbox.
- Dashboard Admin dilindungi Neon Auth dan dibatasi ke `ADMIN_EMAIL`.
- Admin dapat menghubungkan beberapa akun Microsoft, mengaktifkan/menonaktifkan akses Guest, atau memutuskan koneksi.
- Refresh token Microsoft disimpan terenkripsi AES-256-GCM di Neon; token tidak dikirim ke browser.

## Konfigurasi Microsoft
Buat App Registration di Microsoft Entra ID sebagai aplikasi web confidential client. Tambahkan redirect URI yang sama persis dengan `MICROSOFT_REDIRECT_URI`, aktifkan delegated permissions `User.Read` dan `Mail.Read`, lalu gunakan client ID, client secret, dan tenant ID sebagai environment variables server-side. Izinkan akun organisasi/pribadi yang memang diperlukan melalui supported account types yang sesuai.

## Environment
Salin `.env.example` ke `.env.local` untuk pengembangan lokal. Rahasia hanya boleh disimpan sebagai environment variables server-side; jangan commit file rahasia.

## Catatan akses
Guest tidak perlu login, sehingga mailbox yang diaktifkan untuk Guest dapat dicari oleh siapa pun yang memiliki URL aplikasi. Admin harus hanya mengaktifkan mailbox yang memang disetujui untuk dibagikan. API Guest hanya dapat membaca mailbox dengan `is_shared = true` dan tidak menyediakan akses tulis atau pengiriman email.
