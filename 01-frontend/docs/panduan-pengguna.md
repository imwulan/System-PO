# Panduan Pengguna: PO Sate Beringin

## Mencatat PO baru
1. Tekan **Catat PO** (tombol oranye di kanan bawah).
2. Isi **nama** (wajib) dan HP (boleh kosong).
3. Pilih menu: **SB** sate besar, **SK** sate kecil, **SBT** sate besar tanpa kulit (Rp2.000), **SKT** sate kecil tanpa kulit (Rp1.400), **L** lontong, **SL** sate lontong. Menu di luar itu: tekan **+ Menu lain**, tulis nama, harga per satuan, jumlah, dan satuannya (tusuk/porsi/bungkus). SBT, SKT, dan menu lain tampil sendiri-sendiri di rekap; menu lain tidak dihitung sebagai lontong.
   - SB/SK/SBT/SKT/L: isi **Jumlah**, atau pilih **Nominal (Rp)** kalau pembeli bilang "400 ribu sate". Aplikasi menghitung perkiraan tusuk (dibulatkan ke atas).
   - SL: pilih Sate besar/kecil, lalu paket (Rp15.000 / Rp20.000 untuk besar, Rp10.000 untuk kecil).
     Kalau pembeli mau isi lain (**custom**), cukup ubah **Sate per porsi** dan **Lontong per porsi** (lontong boleh pecahan, mis. 1,5). Harga tidak diketik: aplikasi menghitung sendiri, sate besar Rp1.800 atau sate kecil Rp1.200 per tusuk, ditambah lontong Rp2.000. Contoh: 5 sate besar + 1,5 lontong = Rp12.000 per porsi.
     Isi yang sama persis dengan paket tetap memakai harga paket (7 sate besar + 1 lontong = Rp15.000).
     PO lama tetap memakai harga yang dulu dicatat, sampai isi atau ukurannya diubah.
4. Pilih **Diambil** (rumah/warung, siapa yang ambil) atau **Diantar** (alamat dan siapa yang mengantar). Isi **tanggal dan jam** (hanya jam **05.00 sampai 21.00**; di luar itu PO ditolak). Untuk sate lontong, lontong per porsi boleh pecahan (mis. 1,5 atau 2).
5. Pilih **wadah** dan isi **biaya packing** kalau pakai craft box/mika/styrofoam/thinwall. Kertas bungkus gratis.
6. Pilih pembayaran: Belum bayar / DP (isi nominal) / Lunas, lalu Cash / QRIS / Transfer.
7. Pilih **Dicatat oleh** (nama kamu). Kalau belum ada, ketik di "Tambah nama".
8. Tekan **Simpan PO**.

Kalau muncul kotak kuning "Kemungkinan pesanan dobel", cek PO yang disebut. Kalau memang beda pesanan, tekan **Tetap simpan**.

## Tempel chat WA
1. Salin pesan pelanggan di WhatsApp.
2. Tekan **Tempel chat WA** (kanan bawah), tempel, lalu **Baca pesan**.
3. Formulir terbuka sudah terisi. Bandingkan dengan pesan asli di bagian atas, terutama yang bertanda kuning **Perlu dicek**.
4. Lengkapi yang kosong, lalu **Simpan PO**. Tanpa menekan Simpan, tidak ada yang tersimpan.

Untuk sate lontong: kalau chat menyebut harga di luar paket (mis. "12rb"), isinya dihitung dari harga itu dan dibulatkan ke atas, sehingga harga per porsi bisa sedikit lebih tinggi (12rb jadi Rp12.800). Bagian ini selalu bertanda **Perlu dicek**: pastikan ke pembeli.

Kalau pesannya berisi perubahan atau pembatalan, aplikasi memberi tahu dan menawarkan mencari PO yang lama. Teks dibaca di HP itu saja.

## Melihat, mengubah, membatalkan
- Daftar diurutkan dari yang paling awal. "Siapkan:" di atas daftar adalah total tusuk dan lontong yang harus disiapkan hari itu.
- Tekan kartu PO untuk melihat detail. Dari sana: **Ubah**, **Batalkan** (ada konfirmasi), **Sudah diambil/diantar**, **Tandai sudah lunas**.
- PO yang dibatalkan atau selesai pindah ke **Riwayat** dan bisa **Diaktifkan lagi**.
- PO yang waktunya sudah lewat tapi belum ditandai selesai tampil "Terlewat".
- Kolom cari mencari di semua tanggal.

## Pengingat
Tekan lonceng. Di dalam aplikasi: ringkasan besok (setelah 09.00), ringkasan hari ini (setelah 05.00), dan PO yang tinggal 1 jam. Notifikasi HP otomatis (H-1 09.00, hari-H 05.00, 1 jam sebelum) baru aktif setelah server disiapkan (lihat integrasi.md), lalu tiap HP menekan "Aktifkan notifikasi".

## Catatan
- Mode lokal: data hanya ada di HP/browser itu. Agar semua HP melihat data yang sama, perlu Supabase.
- Di iPhone, notifikasi hanya bisa setelah aplikasi dipasang ke Layar Utama.


## Rekap produksi harian
Di tiap hari tampil kotak **Siapkan**: total tusuk sate besar dan kecil, serta total lontong yang dibagi dua sesi:
- **Godokan malam**: lontong untuk PO jam 05.00 sampai 12.00 (direbus malam sebelumnya).
- **Godokan pagi**: lontong untuk PO jam 12.01 sampai 21.00 (direbus pagi harinya).

Sate lontong ikut dihitung. Angka yang sama ada di notifikasi H-1 (09.00). Aplikasi tidak menghitung kilogram bahan baku; angka ini bahan untuk perkiraan pembelian.
