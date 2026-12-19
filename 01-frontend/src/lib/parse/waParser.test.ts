// Contoh chat buatan. Semua nama, nomor, dan alamat FIKTIF: jangan diganti chat pelanggan asli.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseOrderText, type ParseResult } from "./waParser";

const HARI_INI = "2026-12-18"; // Jumat

/** Item diringkas: "SB:50", "SB:Rp400000", "SL-besar:5@15000(7+1)". */
const ringkas = (r: ParseResult) =>
  (r.draft.items ?? []).map((l) =>
    l.kind === "SL"
      ? `SL-${l.ukuran}:${l.qty}@${l.hargaPorsi}(${l.satePerPorsi}+${l.lontongPerPorsi})`
      : l.nominal != null
        ? `${l.kind}:Rp${l.nominal}`
        : `${l.kind}:${l.qty}`,
  );

interface Harap {
  items?: string[];
  nama?: string;
  hp?: string;
  tanggal?: string;
  jam?: string;
  cara?: "ambil" | "antar";
  alamat?: string;
  lokasiAmbil?: "rumah" | "warung";
  wadah?: string;
  statusBayar?: string;
  dp?: number;
  metode?: string;
  jenis?: ParseResult["jenisPesan"];
  cek?: string[]; // harus ada di perluDicek
  takCek?: string[]; // tidak boleh ada di perluDicek
}

function periksa(teks: string, h: Harap) {
  const r = parseOrderText(teks, HARI_INI);
  const aktual: Record<string, unknown> = {};
  const harap: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(h)) {
    if (k === "cek" || k === "takCek") continue;
    harap[k] = v;
    aktual[k] = k === "items" ? ringkas(r) : k === "jenis" ? r.jenisPesan : r.draft[k as keyof typeof r.draft];
  }
  assert.deepEqual(aktual, harap);
  for (const k of h.cek ?? []) assert.ok(r.perluDicek.includes(k), `"${k}" harus perlu dicek, dapat: ${r.perluDicek}`);
  for (const k of h.takCek ?? []) assert.ok(!r.perluDicek.includes(k), `"${k}" tidak boleh perlu dicek`);
}

const CONTOH: [string, string, Harap][] = [
  ["lengkap dan rapi", "Halo, mau pesan sate besar 50 tusuk dan lontong 10 buat besok jam 9 pagi, atas nama Rina Contoh. Diambil di warung ya",
    { items: ["SB:50", "L:10"], nama: "Rina Contoh", tanggal: "2026-12-19", jam: "09:00", cara: "ambil", lokasiAmbil: "warung", jenis: "baru", takCek: ["items", "tanggal", "jam", "nama", "cara"] }],
  ["nominal rb", "pesen sate besar 400rb utk lusa jam 10, a.n Budi Fiktif",
    { items: ["SB:Rp400000"], nama: "Budi Fiktif", tanggal: "2026-12-20", jam: "10:00", jenis: "baru" }],
  ["nominal ribu + tanggal bulan", "Order sate kecil 250 ribu tgl 20 desember jam 09.30 atas nama Sari",
    { items: ["SK:Rp250000"], nama: "Sari", tanggal: "2026-12-20", jam: "09:30" }],
  ["nominal Rp bertitik + antar", "Sate besar Rp400.000 diantar ke Jl. Mawar No. 12 RT 02, hari ini jam 11. a.n. Dewi",
    { items: ["SB:Rp400000"], cara: "antar", alamat: "Jl. Mawar No. 12 RT 02", tanggal: "2026-12-18", jam: "11:00", nama: "Dewi" }],
  ["SB SK L singkatan", "sb 30, sk 20, L 5. bsk jam 3 sore. an. Tono",
    { items: ["SB:30", "SK:20", "L:5"], tanggal: "2026-12-19", jam: "15:00", nama: "Tono" }],
  ["jumlah sebelum jenis", "50 tusuk sate kecil sama 8 lontong utk hari ini jam 7 malam",
    { items: ["SK:50", "L:8"], tanggal: "2026-12-18", jam: "19:00" }],
  ["SL paket 15rb", "sate lontong 15rb 5 porsi besok jam 12 siang",
    { items: ["SL-besar:5@15000(7+1)"], tanggal: "2026-12-19", jam: "12:00" }],
  ["SL singkatan paket 20rb", "SL 20rb 3 porsi, lusa jam 8 pagi",
    { items: ["SL-besar:3@20000(10+1)"], tanggal: "2026-12-20", jam: "08:00" }],
  ["SL kecil", "sate lontong kecil 4 porsi besok jam 10",
    { items: ["SL-kecil:4@10000(7+1)"] }],
  ["porsi tanpa harga: tebak paket, tandai", "pesan sate lontong 2 porsi hari ini jam 4 sore",
    { items: ["SL-besar:2@15000(7+1)"], jam: "16:00", cek: ["items"] }],
  ["ukuran sate tidak disebut", "mau sate 100 tusuk besok jam 9",
    { items: ["SB:100"], cek: ["items"] }],
  ["nama hari berikutnya", "sate besar 20 hari minggu jam 10 pagi",
    { items: ["SB:20"], tanggal: "2026-12-20" }],
  ["nama hari sama dengan hari ini: ambigu", "sate besar 20 jumat jam 10",
    { tanggal: "2026-12-25", cek: ["tanggal"] }],
  ["tanggal 20/12 dan jam titik", "sate kecil 40, 20/12, 09.30",
    { items: ["SK:40"], tanggal: "2026-12-20", jam: "09:30" }],
  ["tanggal tahun depan", "sate besar 25 tanggal 2 januari jam 10",
    { tanggal: "2027-01-02" }],
  ["HP 08 dengan strip", "sate besar 10 besok jam 9 hp 0812-0000-1111",
    { hp: "081200001111", items: ["SB:10"] }],
  ["HP +62 dengan spasi", "besok jam 9 sate kecil 15. WA saya +62 812 0000 2222",
    { hp: "081200002222", items: ["SK:15"] }],
  ["ekspor WA Android: nama pengirim", "18/12/26, 07.45 - Wati Rekaan: mau pesan sate besar 30 buat besok jam 9",
    { nama: "Wati Rekaan", items: ["SB:30"], tanggal: "2026-12-19", jam: "09:00" }],
  ["ekspor WA iOS, dua baris", "[18/12/26 08.01.12] Joko Palsu: mas pesen sate kecil\n[18/12/26 08.01.40] Joko Palsu: 60 tusuk, lusa jam 5 sore",
    { nama: "Joko Palsu", items: ["SK:60"], tanggal: "2026-12-20", jam: "17:00" }],
  ["ekspor kemarin: 'besok' dihitung dari tanggal pesan", "17/12/26, 20.10 - Lina Karangan: besok jam 10 sate besar 20 ya",
    { tanggal: "2026-12-18", jam: "10:00", cek: ["tanggal"] }],
  ["DP transfer", "sate besar 200 tusuk besok jam 8 pagi, DP 100rb sudah transfer. a.n Maya",
    { items: ["SB:200"], statusBayar: "dp", dp: 100000, metode: "transfer" }],
  ["lunas qris + mika", "sate kecil 30 pakai mika, sudah lunas via qris. besok jam 11",
    { items: ["SK:30"], wadah: "mika", statusBayar: "lunas", metode: "qris" }],
  ["styrofoam salah eja", "sate besar 30 besok jam 11 wadah sterofom",
    { wadah: "styrofoam" }],
  ["kertas", "lontong 20 dibungkus kertas aja, hari ini jam 2 siang",
    { items: ["L:20"], wadah: "kertas", jam: "14:00" }],
  ["salah ketik berat", "psen stae bsar 50 tsk sm lontng 10 bsok jm 9 pgi",
    { items: ["SB:50", "L:10"], tanggal: "2026-12-19", jam: "09:00" }],
  ["salah ketik ringan", "sate kcil 45 tusk utk besuk jam 16.00",
    { items: ["SK:45"], tanggal: "2026-12-19", jam: "16:00" }],
  ["jam tanpa keterangan: ambigu", "sate besar 10 besok jam 7",
    { jam: "07:00", cek: ["jam"] }],
  ["jam di luar layanan tetap diisi dan ditandai", "sate besar 10 besok jam 11 malam",
    { jam: "23:00", cek: ["jam"] }],
  ["tanpa tanggal: jangan dianggap hari ini", "mau pesan sate besar 50 tusuk",
    { items: ["SB:50"], tanggal: undefined, jam: undefined, cek: ["tanggal", "jam", "nama", "cara"] }],
  ["dua jam: ambigu", "sate besar 20 besok jam 9 atau jam 10 ya",
    { jam: "09:00", cek: ["jam"] }],
  ["dua tanggal: koreksi", "sate besar 20 besok eh lusa aja jam 10",
    { tanggal: "2026-12-20", cek: ["tanggal"] }],
  ["tidak jadi diantar", "sate besar 20 besok jam 10, gak usah diantar, diambil aja di rumah",
    { cara: "ambil", lokasiAmbil: "rumah", alamat: undefined }],
  ["alamat berisi angka bulan", "besok jam 10 sate kecil 50 antar ke Jl. 17 Agustus no 5",
    { items: ["SK:50"], cara: "antar", alamat: "Jl. 17 Agustus no 5", tanggal: "2026-12-19" }],
  ["format order", "FORMAT ORDER\nAtas nama: Putri Contoh\nNo WA: 081200003333\nTanggal, jam pesan: 24 Desember 2026 jam 4 sore\nJumlah pesanan: sate besar 100 tusuk, lontong 15\nPembayaran: cash\nCatatan: bumbu dipisah",
    { nama: "Putri Contoh", hp: "081200003333", tanggal: "2026-12-24", jam: "16:00", items: ["SB:100", "L:15"], metode: "cash" }],
  ["batal", "maaf kak pesanan atas nama Rina Contoh besok batal ya",
    { jenis: "batal", nama: "Rina Contoh" }],
  ["gak jadi", "mas sorry gak jadi pesen satenya",
    { jenis: "batal" }],
  ["ubah jam", "kak pesananku tadi jamnya diganti jadi jam 11 ya",
    { jenis: "ubah", jam: "11:00" }],
  ["tambah pesanan lama", "mau nambah lontong 5 untuk pesanan yang tadi",
    { jenis: "ubah", items: ["L:5"] }],
  ["'tambah' di pesanan baru tetap baru", "pesan sate besar 50 tambah lontong 10 besok jam 9",
    { jenis: "baru", items: ["SB:50", "L:10"] }],
  ["bukan pesanan", "Selamat pagi, warungnya buka jam berapa ya?",
    { jenis: "lainnya", items: [] }],
  ["angka kata", "pesan lontong sepuluh sama sate besar lima puluh tusuk besok jam sembilan pagi",
    { items: ["L:10", "SB:50"], jam: "09:00" }],
  ["setengah jam", "sate besar 20 besok jam setengah 10 pagi",
    { jam: "09:30" }],
  ["harga satuan penentu ukuran", "sate @1200 x 75 besok jam 10",
    { items: ["SK:75"] }],
  // Ditemukan lewat uji tambahan (gagal pada versi pertama parser).
  ["nama tidak menelan tanggal", "sate besar 20 atas nama Rina besok jam 9",
    { nama: "Rina", tanggal: "2026-12-19", jam: "09:00" }],
  ["nama tidak menelan jam", "pesanan an. Pak Harto jam 12 sate besar 15",
    { nama: "Pak Harto", jam: "12:00", items: ["SB:15"] }],
  ["nanti sore jam 5", "nanti sore jam 5 sate besar 20",
    { tanggal: "2026-12-18", jam: "17:00" }],
  ["'lontong sate' = sate lontong", "pesen lontong sate 3 porsi 20rb besok jam 10",
    { items: ["SL-besar:3@20000(10+1)"] }],
  ["bungkus isi tusuk", "mau order sate kecil 2 bungkus isi 10 tusuk",
    { items: ["SK:20"], cek: ["items"] }],
  ["nominal per bungkus", "pesan sate 10 rb an 5 bungkus",
    { items: ["SB:Rp50000"], cek: ["items"] }],
  ["kodi", "sate besar 1 kodi besok jam 9",
    { items: ["SB:20"], cek: ["items"] }],
  ["setengah kodi", "sate besar setengah kodi, lontong 5",
    { items: ["SB:10", "L:5"], cek: ["items"] }],
  ["angka kata ratusan", "sate besar seratus lima puluh tusuk",
    { items: ["SB:150"] }],
  ["minggu depan bukan hari Minggu", "minggu depan pesan sate besar 100",
    { tanggal: undefined, cek: ["tanggal"] }],
  ["alamat berhenti sebelum 'kirim jam'", "alamat: Jl. Kenanga 5 depan masjid, kirim jam 11 sate kecil 60",
    { alamat: "Jl. Kenanga 5 depan masjid", jam: "11:00" }],
  ["ubah jumlah pesanan kemarin", "Pak, yang kemarin 50 tusuk jadi 70 ya",
    { jenis: "ubah" }],
  ["batal antar, jadi ambil", "gak jadi diantar mas, saya ambil aja",
    { jenis: "ubah", cara: "ambil" }],
];

// Sate lontong custom: harga mengikuti isi (SB 1.800, SK 1.200, L 2.000).
const SL_CUSTOM: [string, string, Harap][] = [
  ["nominal di luar paket", "sate lontong 12rb 3 porsi besok jam 9",
    { items: ["SL-besar:3@12800(6+1)"], cek: ["items"] }],
  ["nominal di luar paket, kecil", "sate lontong kecil 12rb 2 porsi besok jam 9",
    { items: ["SL-kecil:2@12800(9+1)"], cek: ["items"] }],
  ["nominal yang pas setelah dibulatkan", "sate lontong 17000 1 porsi besok jam 9",
    { items: ["SL-besar:1@18200(9+1)"], cek: ["items"] }],
  ["porsi lalu isi", "sate lontong 3 porsi isi 5 sate 1,5 lontong besok jam 9",
    { items: ["SL-besar:3@12000(5+1.5)"], cek: ["items"] }],
  ["isi lalu porsi, ukuran disebut", "sate lontong kecil isi 8 tusuk lontong 2, 4 porsi besok jam 9",
    { items: ["SL-kecil:4@13600(8+2)"], takCek: ["items"] }],
  ["isi tanpa kata 'isi'", "sate lontong besar 12 tusuk 2 lontong 5 porsi besok jam 9",
    { items: ["SL-besar:5@25600(12+2)"], takCek: ["items"] }],
  ["per porsi di belakang", "pesan 2 porsi sate lontong kecil, 10 sate 1 lontong per porsi besok jam 9",
    { items: ["SL-kecil:2@14000(10+1)"], takCek: ["items"] }],
  ["lontong setengah", "sate lontong besar 2 porsi isi 6 sate satu setengah lontong besok jam 9",
    { items: ["SL-besar:2@13800(6+1.5)"] }],
  ["isi sama dengan paket memakai harga paket", "sate lontong besar isi 7 sate 1 lontong 4 porsi besok jam 9",
    { items: ["SL-besar:4@15000(7+1)"] }],
  ["isi dan nominal tidak cocok", "sate lontong besar 2 porsi 15rb isi 5 sate 1 lontong besok jam 9",
    { items: ["SL-besar:2@11000(5+1)"], cek: ["items"] }],
  ["lontong per porsi tidak disebut", "sate lontong besar 3 porsi isi 5 tusuk besok jam 9",
    { items: ["SL-besar:3@11000(5+1)"], cek: ["items"] }],
  ["menu satuan di samping SL custom", "sate lontong besar isi 5 sate 1 lontong 2 porsi, sama sate kecil 30 besok jam 9",
    { items: ["SL-besar:2@11000(5+1)", "SK:30"] }],
  ["'sate lontong' diikuti menu terpisah bukan isi", "sate lontong 2 porsi, sate besar 10, lontong 5 besok jam 9",
    { items: ["SL-besar:2@15000(7+1)", "SB:10", "L:5"] }],
  ["isi dengan @", "sl 2 porsi @ 10 sate 2 lontong besok jam 9",
    { items: ["SL-besar:2@22000(10+2)"] }],
  ["dua isi berbeda", "sate lontong isi 5 sate 1 lontong 3 porsi dan 2 porsi isi 10 sate 2 lontong",
    { items: ["SL-besar:3@11000(5+1)", "SL-besar:2@22000(10+2)"], cek: ["items"] }],
  ["'bungkus isi' sate biasa tidak terpengaruh", "sate kecil 2 bungkus isi 10 tusuk, sate lontong 1 porsi 15rb",
    { items: ["SK:20", "SL-besar:1@15000(7+1)"] }],
];
for (const [judul, teks, harap] of SL_CUSTOM) test(`SL custom: ${judul}`, () => periksa(teks, harap));

test("SL custom: isi setelah jumlah porsi tanpa kata 'isi'", { todo: "belum dikenali; perlu kata 'isi', '@', atau 'per porsi'" }, () =>
  periksa("sate lontong 3 porsi lontongnya 2 satenya 6", { items: ["SL-besar:3@14800(6+2)"] }));

// Keterbatasan yang belum ditangani: tetap dijalankan dan dilaporkan sebagai TODO.
test("chat: porsi dipecah dua harga", { todo: "baru terbaca satu baris, items ditandai perlu dicek" }, () =>
  periksa("sate lontong 5 ya mas, 3 yang 15rb 2 yang 20rb", { items: ["SL-besar:3@15000(7+1)", "SL-besar:2@20000(10+1)"] }));

for (const [judul, teks, harap] of CONTOH) test(`chat: ${judul}`, () => periksa(teks, harap));

test("teks kosong tidak menghasilkan apa-apa", () => {
  const r = parseOrderText("   ", HARI_INI);
  assert.equal(r.jenisPesan, "lainnya");
  assert.deepEqual(r.draft.items ?? [], []);
  assert.deepEqual(r.tidakTerbaca, []);
});

test("baris yang tidak dipahami dilaporkan, salam diabaikan", () => {
  const r = parseOrderText("Assalamualaikum\nsate besar 10 besok jam 9\nnanti yang pakai baju merah ya", HARI_INI);
  assert.deepEqual(r.tidakTerbaca, ["nanti yang pakai baju merah ya"]);
});

test("permintaan bumbu/pedas masuk catatan dan ditandai", () => {
  const r = parseOrderText("sate besar 10 besok jam 9\nbumbunya dipisah, jangan pedas", HARI_INI);
  assert.equal(r.draft.catatan, "bumbunya dipisah, jangan pedas");
  assert.ok(r.perluDicek.includes("catatan"));
});

test("fungsi murni: hasil sama untuk masukan sama", () => {
  const teks = "sate besar 10 besok jam 9";
  assert.deepEqual(parseOrderText(teks, HARI_INI), parseOrderText(teks, HARI_INI));
});
