# Catatan perubahan berdasarkan review PIC UMKM

## Latar
Setelah mencoba prototipe tim, PIC UMKM (Sri Wulandari, mewakili Sate Beringin Pak Mail) menilai kebutuhan nyata yang paling mendesak adalah **pencatatan PO yang tidak terlupa**. Kejadian kemarin: ada PO yang lupa dibuatkan, sehingga harus dikerjakan dadakan dan mengganggu antrean pembeli langsung.

## Prioritas hasil review
1. Catat PO cepat: nama, HP opsional, SB/SK/L/SL, pesan berdasarkan nominal.
2. Urut tanggal dan jam ambil; lihat, ubah, batalkan.
3. Pengingat H-1 (09.00), hari-H (05.00), 1 jam sebelum.
4. Peringatan PO dobel.
5. Status bayar (belum/DP/lunas; cash/QRIS/transfer), ambil (rumah/warung, siapa) atau antar (alamat, siapa).
6. Pencatat ("dicatat oleh") untuk menanyakan hal urgent.

## Keputusan produk
- Modul kasir/dapur dan cetak struk **ditunda**: belum ada kasir penuh waktu; penjualan langsung memakai alur PO yang sama.
- Prototipe/tim lain tidak diubah. Aplikasi ini standalone dulu, integrasi di akhir.

## Tetap selaras dengan rencana proyek (cek ulang dengan dokumen plan tim)
- Input pesanan, daftar/antrean berurut, perubahan status: ada.
- Penyimpanan cloud (Supabase) dan akses publik (Vercel): disiapkan (schema, adapter, panduan).
- Pembacaan chat WhatsApp oleh AI: titik sambung disiapkan (`OrderDraft`), belum disambung.
- Dokumentasi: panduan pengguna, hasil uji, panduan integrasi tersedia.
- Yang berubah dari plan: Kasir/Dapur ditunda; ditambah pengingat dan peringatan dobel berdasarkan review UMKM.

Saran: tulis perubahan ini di logbook sebagai "hasil evaluasi/UAT awal bersama UMKM" dan beri tahu mentor agar cakupan disepakati.
