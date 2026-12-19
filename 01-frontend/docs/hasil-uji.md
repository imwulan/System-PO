# Hasil uji

Tanggal uji: 18 Des 2026. Lingkungan: Next.js 16.5.3 build produksi (`next start`), Chrome, layar 390x844 (HP) dan 1100x800, zona waktu Asia/Jakarta.

## A. Uji logika (19 tes, `npx tsx --test src/lib/logic.test.ts`): 19 lulus
Juga dijalankan dengan TZ=Asia/Jakarta dan TZ=America/New_York (hasil sama; waktu dihitung eksplisit WIB).
- Harga SB 1.800, SK 1.200, L 2.000; pesan nominal dibulatkan ke atas (400rb sate besar = 223 tusuk).
- Sate lontong: paket baku memakai harga paket; custom dihitung dari isi (sate x harga + lontong x 2.000); harga PO lama tidak dihitung ulang.
- Total, DP, lunas, sisa (termasuk packing).
- Urut tanggal lalu jam; nomor PO berurutan.
- Peringatan dobel: nama/HP sama, hari sama vs lain, abaikan PO batal dan diri sendiri.
- Validasi: nama, pesanan, jam, alamat/pengantar, DP, cara bayar, pencatat; jumlah kosong/0/negatif/pecahan ditolak.
- Jam layanan 05.00-21.00 (04.59 dan 21.01 ditolak); lontong per porsi pecahan; sesi lontong (12.00 = malam, 12.01 = pagi); rekap harian per sesi; pengingat H-1 memuat rekap lontong.
- Pengingat: H-1 09.00, hari-H 05.00, 1 jam sebelum; PO batal tidak memicu; ubah jam ikut berubah; jendela 6 menit; pengingat dalam aplikasi; pembagian tab.

## B. Uji UI otomatis (Playwright + Chrome): 45 lulus, 0 gagal, tanpa galat konsol
Alur: data uji disuntik lewat localStorage (aplikasi mulai kosong); daftar urut jam dan rekap "Siapkan" (tusuk, lontong malam/pagi); jam di luar 05.00-21.00 ditolak; lontong 1,5 per porsi; simpan kosong menampilkan galat; peringatan dobel (muncul dan hilang); jumlah negatif ditolak; total SB+SL+L nominal; SL kecil/besar, preset dan custom; antar wajib alamat dan pengantar; packing; DP wajib cara bayar; simpan dan toast; PO muncul di tab Besok dengan sisa DP; detail; tandai lunas; ubah jam dan urutan berubah; batal lalu ke Riwayat lalu aktifkan lagi; tandai selesai; cari (ada/tidak ada); panel pengingat dan status notifikasi jujur; data bertahan setelah reload; kosongkan data; layar lebar.

## B2. Uji login dan adapter Supabase terhadap server TIRUAN (Playwright, 14 lulus)
Server Supabase ditiru lewat pencegat permintaan, jadi ini menguji kode kita, bukan Supabase asli. Tanpa login tidak ada permintaan data; email/sandi kosong dan sandi salah menampilkan pesan jelas; login benar masuk; permintaan memakai token login (bukan kunci anon); kolom terkirim sesuai skema (snake_case); PO baru muncul dari data server; status selesai terkirim lewat PATCH; keluar kembali ke layar Masuk.

## B3. Tempel chat WA
Tes: `src/lib/parse/waParser.test.ts`, 61 tes (56 contoh chat buatan, 4 tes perilaku, 1 TODO); 60 lulus, 1 TODO gagal: porsi sate lontong dipecah dua harga dalam satu kalimat.
43 contoh pertama lulus sekaligus, tetapi ditulis oleh pembuat parser yang sama. 30 kalimat tambahan menemukan bug (nama menelan kata sesudahnya sehingga jam/tanggal hilang, "nanti sore jam 5" jadi 05.00, "kodi", dll.) yang lalu diperbaiki dan dijadikan tes.
Uji UI (Playwright + Chrome, 390x844): 18 lulus. Termasuk: tidak tersimpan otomatis, dobel dan jam layanan tetap berlaku, pesan batal ditahan, tidak ada permintaan ke luar.

## B4. Sate lontong custom
`logic.test.ts` + `waParser.test.ts`: 102 tes, 100 lulus, 2 TODO (porsi dipecah dua harga; isi sesudah jumlah porsi tanpa kata "isi").
Uji UI (Playwright + Chrome, 390x844): 15 lulus, termasuk mengetik 1.5 dan 0.5 di kolom lontong dan PO lama yang harganya tidak berubah.

## C. Belum diuji (jujur)
- Akurasi pembacaan pada chat pelanggan asli.
- **Supabase sungguhan**: skema SQL, aturan RLS (hanya pengguna login), login, dan adapter belum dijalankan pada project asli. Bagian B2 hanya menguji dengan tiruan.
- **Notifikasi HP sungguhan** (Web Push): kode subscribe, service worker, dan endpoint cron sudah ditulis dan build lolos, tetapi belum dijalankan dengan Supabase, kunci VAPID, penjadwal, dan HP asli.
- Adapter Supabase terhadap database asli dan sinkron dua HP.
- Perangkat nyata: iPhone/Android lama, pasang ke Layar Utama.
- Uji pengguna (UAT) dengan pemilik warung.
- Sambungan ke layanan AI tim.
- Biaya packing per wadah belum diketahui, jadi default Rp0 dan diisi manual.
