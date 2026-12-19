# Integrasi dan aktivasi

## 1. Data bersama (Supabase) + login
1. Buat project di supabase.com. Jalankan `supabase/schema.sql` di SQL Editor (New query, paste, Run).
2. **Matikan pendaftaran umum:** Authentication > Sign In / Providers (atau Settings) > matikan "Allow new users to sign up". Tanpa ini, orang asing bisa mendaftar sendiri.
3. **Buat akun bersama:** Authentication > Users > Add user, isi email dan kata sandi kuat, centang auto-confirm. Bagikan hanya ke keluarga/pegawai.
4. Salin `.env.example` ke `.env.local`, isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` (kunci anon/publishable saja, dari Project Settings > API).
5. Jalankan ulang `npm run dev`. Aplikasi pindah dari mode lokal ke Supabase dan menampilkan layar Masuk.
6. Catatan: tanpa login, tidak ada yang bisa membaca data (RLS). Semua pengguna login punya akses yang sama; peran terpisah belum ada.
7. Login dan adapter Supabase **belum diuji terhadap Supabase sungguhan** (hanya terhadap tiruan lokal). Uji sendiri: masuk di HP A, catat PO, cek muncul di HP B maksimal 5 detik.

## 2. Notifikasi HP (Web Push)
Perlu: Supabase (langkah 1), hosting (Vercel), dan penjadwal.
1. `npx web-push generate-vapid-keys`. Isi `NEXT_PUBLIC_VAPID_PUBLIC_KEY` dan `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (mailto), `CRON_SECRET` (acak panjang), dan `SUPABASE_SERVICE_ROLE_KEY` **di environment variable Vercel saja** (jangan commit, jangan di chat).
2. Deploy ke Vercel (Root Directory = `01-frontend`).
3. Penjadwal: Vercel Hobby hanya cron harian, jadi pakai penjadwal luar gratis (mis. cron-job.org): panggil `GET https://DOMAIN/api/cron/reminders` **tiap 5 menit** dengan header `Authorization: Bearer <CRON_SECRET>`.
4. Di tiap HP: buka aplikasi, lonceng, **Aktifkan notifikasi di HP ini**. iPhone: pasang ke Layar Utama dulu.
5. Endpoint hanya mengirim pengingat yang jatuh tempo dalam 6 menit terakhir dan mencatat yang sudah terkirim (tabel `sent_reminders`), jadi aman dipanggil tiap 5 menit. Jadwal: H-1 09.00, hari-H 05.00, 1 jam sebelum (WIB).
6. **Belum diuji end-to-end** (butuh Supabase, VAPID, dan HP sungguhan). Yang sudah diuji: logika penentuan pengingat (unit test).

## 3. Sambungan ke AI (chat WhatsApp jadi PO)
Belum disambung. Saat ini "Tempel chat WA" memakai aturan di browser. Titik sambung: `parseOrder` di `src/lib/parse/index.ts`. Ganti isinya dengan `POST /api/v1/ai/parse-order` yang mengembalikan `ParseResult` (`draft`, `perluDicek`, `tidakTerbaca`, `jenisPesan`); UI tidak perlu diubah. Penyimpanan tetap manual lewat formulir. Begitu disambung, teks chat (bisa berisi nama, nomor, alamat) keluar dari HP: sepakati dulu penanganannya dan ubah keterangan privasi di `PasteSheet`.

## 4. Deploy
Vercel: import repo, Root Directory `01-frontend`, isi environment variable, Deploy.
