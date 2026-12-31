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
- Pencarian Admin dan Guest menggabungkan hasil dari beberapa mailbox dan mengurutkannya dari yang terbaru.
- API Guest dibatasi jumlah permintaannya per alamat IP untuk mengurangi penyalahgunaan.
- Dashboard Admin dilindungi Neon Auth, hanya menerima email yang sama dengan `ADMIN_EMAIL`, dan mensyaratkan email terverifikasi.
- Admin dapat menghubungkan beberapa akun Microsoft, mengaktifkan/menonaktifkan akses Guest, atau memutuskan koneksi.
- Admin dapat mengurutkan hasil, menyembunyikan hasil dari daftar Admin (tanpa menghapus email Outlook), dan memilih akun secara acak tanpa pengulangan sampai undian direset.
- Refresh token Microsoft disimpan terenkripsi AES-256-GCM di Neon; token tidak dikirim ke browser.

## Database migrations
Jalankan file SQL secara berurutan pada branch Neon yang dipakai aplikasi:
1. `db/migrations/001_shared_mailbox.sql`
2. `db/migrations/002_guest_api_rate_limit.sql`
3. `db/migrations/003_legacy_mailbox_reconnect.sql`

Jalankan migrasi sebelum deployment aplikasi yang memakai versi kode ini.

## Konfigurasi Microsoft
Buat App Registration di Microsoft Entra ID sebagai aplikasi web confidential client. Tambahkan redirect URI yang sama persis dengan `MICROSOFT_REDIRECT_URI`, aktifkan delegated permissions `User.Read` dan `Mail.Read`, lalu gunakan client ID, client secret, dan tenant ID sebagai environment variables server-side. Izinkan akun organisasi/pribadi yang memang diperlukan melalui supported account types yang sesuai.

## Environment
Salin `.env.example` ke `.env.local` untuk pengembangan lokal. Rahasia hanya boleh disimpan sebagai environment variables server-side; jangan commit file rahasia.

Environment yang diperlukan:
- Neon Auth: `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`
- Neon Postgres: `DATABASE_URL`
- Admin: `ADMIN_EMAIL`
- Microsoft: `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID`, `MICROSOFT_REDIRECT_URI`
- Enkripsi token: `MAIL_TOKEN_ENCRYPTION_KEY` harus tepat 64 karakter hexadecimal.

## Catatan akses dan privasi
Guest tidak perlu login, sehingga mailbox yang diaktifkan untuk Guest dapat dicari oleh siapa pun yang memiliki URL aplikasi. Admin harus hanya mengaktifkan mailbox yang memang disetujui untuk dibagikan. API Guest hanya dapat membaca mailbox dengan `is_shared = true` dan tidak menyediakan akses tulis atau pengiriman email.

Fitur Random menyimpan riwayat pilihan di penyimpanan browser Admin yang sedang digunakan; riwayat tersebut tidak disinkronkan antarperangkat. Memutuskan koneksi menghapus catatan mailbox dan refresh token terenkripsi dari database aplikasi, tetapi tidak mencabut persetujuan OAuth dari akun Microsoft.
