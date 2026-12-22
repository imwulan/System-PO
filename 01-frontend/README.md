# PO Sate Beringin (01-frontend)

Aplikasi pencatat pesanan pre-order (PO) untuk Sate Beringin Pak Mail. Fokus: **tidak ada PO yang terlupa**.

## Fitur
- **Tempel chat WA**: tempel pesan pelanggan, formulir terisi, kolom yang ragu ditandai kuning "perlu dicek". Tidak ada yang tersimpan sebelum tekan Simpan.
- Catat PO: nama, HP (opsional), pesanan **SB** sate besar (Rp1.800), **SK** sate kecil (Rp1.200), **L** lontong (Rp2.000), **SBT** sate besar tanpa kulit (Rp2.000), **SKT** sate kecil tanpa kulit (Rp1.400), **menu lain** (nama, harga, jumlah, satuan ditulis sendiri), **SL** sate lontong (besar/kecil, paket 15rb = 7 sate + 1 lontong, 20rb = 10 + 1, kecil 10rb = 7 + 1, atau custom: isi jumlah sate dan lontong, harga dihitung otomatis).
- Pesan berdasarkan jumlah atau nominal (mis. Rp400.000 sate = sekitar 223 tusuk, dibulatkan ke atas).
- Daftar PO urut tanggal dan jam ambil; tab Hari ini / Besok / Mendatang / Riwayat; cari nama/HP/alamat/nomor.
- Lihat, ubah, batalkan, tandai selesai, aktifkan lagi.
- Peringatan PO dobel (nama atau HP sama).
- Pembayaran: Belum/DP/Lunas dan Cash/QRIS/Transfer; biaya packing (wadah).
- Diambil (rumah/warung, siapa yang ambil) atau diantar (alamat, siapa yang antar).
- "Dicatat oleh" supaya tahu harus tanya ke siapa.
- Login akun bersama (mode Supabase): tanpa login data tidak bisa dibaca.
- Pengingat: H-1 jam 09.00, hari-H jam 05.00, 1 jam sebelum. Di dalam aplikasi (lonceng) dan, jika server disiapkan, notifikasi HP (Web Push).

## Menjalankan
```
npm install
npm run dev        # http://localhost:3000
npm run lint
npx tsx --test src/lib/logic.test.ts src/lib/parse/waParser.test.ts
npm run build && npm start
```
Tanpa `.env.local`, aplikasi jalan di **mode lokal**: mulai kosong, data tersimpan di HP/browser itu saja. Untuk data bersama di semua HP, hubungkan ke Supabase (lihat `docs/integrasi.md`).

## Tempel chat WA
Pembacaan berjalan sepenuhnya di browser (`src/lib/parse/waParser.ts`, fungsi `parseOrderText`), teks tidak dikirim ke server mana pun. Ini aturan kata kunci, bukan AI: hasilnya wajib dicek.

Sebagian pola diadaptasi dari pekerjaan **Orisa** di `04-data-science/capstone_project_asah.py`: header ekspor WhatsApp, "atas nama"/"a.n", nomor HP +62/08 dengan spasi atau strip, jam "setengah", singkatan SB/SK/SL/L, harga satuan `@1200 x 75`, dan "besok" yang dihitung dari tanggal chat.

Keterbatasan yang diketahui:
- "5 porsi: 3 yang 15rb, 2 yang 20rb" baru terbaca satu baris (ditandai perlu dicek; ada tes TODO).
- Nama hanya diambil dari "atas nama", "a.n", "nama:", atau nama pengirim di ekspor WA. "Saya Bu Ani" tidak dikenali.
- Alamat hanya diambil setelah "antar ke", "kirim ke", atau "alamat".
- "Siapa yang mengambil/mengantar" tidak dibaca.
- Contoh tes adalah chat buatan (nama dan nomor fiktif), belum diukur dengan chat pelanggan asli. Jangan masukkan chat asli ke repo.

## Struktur
- `src/lib`: logika murni (harga, nominal, dobel, validasi, pengingat, waktu WIB) + `data/` (adapter lokal & Supabase)
- `src/components`: tampilan; `src/app/api`: subscribe push dan endpoint cron
- `supabase/schema.sql`, `docs/`, `.interface-design/system.md` (sistem desain)

Panduan: `docs/panduan-pengguna.md`. Aktivasi Supabase/notifikasi/deploy: `docs/integrasi.md`. Hasil uji: `docs/hasil-uji.md`. Catatan perubahan untuk tim/logbook: `docs/perubahan-berdasarkan-review-umkm.md`.
