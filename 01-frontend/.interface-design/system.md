# Sistem desain: PO Sate Beringin

## Intent
- Siapa: keluarga/pegawai warung sate yang mencatat PO sambil melayani pembeli, pegang HP satu tangan, sering terburu-buru.
- Tugas: catat PO dalam < 1 menit, lihat apa yang harus disiapkan dan kapan, tahu siapa yang mencatat.
- Rasa: buku nota warung milik keluarga. Hangat, rapi, tidak berisik. Bukan dashboard korporat, bukan template.

## Domain
Nota, arang/bara, lontong daun pisang, bumbu kacang, tusuk bambu, kertas bungkus, buku tulis bergaris, stempel tinta.

## Dihindari
Gradien ungu/biru, kaca buram, emoji sebagai ikon, semua kartu berradius dan berbayangan sama, tumpukan kartu identik,
angka statistik besar ala dashboard, kalimat kaku ("Pesanan Anda berhasil disimpan!").

## Huruf (next/font, di-host sendiri)
- `font-judul` Zilla Slab 600/700: judul, jam, total. Selalu angka sejajar (`lining-nums`).
- `font-sans` Source Sans 3: semua isi.
- `font-tulis` Kalam 700: **hanya** angka di kotak Siapkan. Jangan dipakai di tempat lain.

## Hierarki
Di tiket: JAM ambil paling besar (39px slab). Lalu nama, isi pesanan, total dan status bayar, pencatat.

## Bentuk (sengaja tidak seragam)
- Lembar (`.nota`): sudut 3px, garis tipis, tanpa bayangan. `.sobek` memberi tepi bawah bergerigi.
- `.buku`: garis biru dan margin merah, untuk Siapkan dan keadaan kosong.
- Tombol: radius 10px; hanya tombol utama yang punya tebal tinta di bawah.
- Isian: seperti menulis di garis (garis bawah tebal).
- Lembar melayang (form/detail): radius 18px, satu-satunya yang berbayang.
- Status: `.stempel` miring untuk LUNAS, DP, Beres, Batal. "Belum bayar" berupa tulisan merah bergaris bawah.

## Warna (lihat globals.css @theme)
- paper #f6efe3 (berserat halus), card #fffbf3, sunk #efe6d6
- ink #2b2420, ink2 #5a4c40, ink3 #6f5f52 (>= 4.5:1 di paper)
- ember #c4410a: aksi utama, mendesak, galat. leaf: lunas/beres. amber: DP dan "perlu dicek".

## Ritme
- Antar hari 40px, judul seksi form 36px, di dalam satu lembar rapat (12px).
- Rata kiri. Yang di kanan hanya angka, stempel, dan tombol utama.
- Area sentuh >= 44px. Periksa di lebar 390px.

## Ikon
SVG buatan sendiri di `ui.tsx`: kisi 24, garis 1.75, ujung bulat.

## Teks
Bahasa warung yang wajar: "Belum ada PO hari ini", "Tinggal 1 jam lagi", "Sudah dicatat: PO-007", "Lagi dicatat…".

## Keadaan
- Kosong: halaman buku dengan tiga tusuk sate dan saran tindakan.
- Memuat: baris nota yang sedang "diisi" (`Memuat`).
- Galat: blok bergaris merah dengan sebab dan tombol "Coba lagi" (`Galat`).
