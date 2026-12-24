import { test } from "node:test";
import assert from "node:assert/strict";
import { fmtNum, rekapHari, rekapText, sesiLontong, lineQty, lineTotal, sumProduction, orderTotal, dibayar, sisaBayar, sortOrders, findDuplicates, emptyDraft, keteranganAmbil, prodText, shortLine, sumOrdersProduction, satePerPorsiFromHarga, hargaSlPorsi, describeLine, tabOf, nextNomor } from "./orders";
import { validateDraft, hasErrors, validateLine } from "./validate";
import { buildEvents, dueEvents, inAppReminders } from "./reminders";
import { wibInstant, ymdWib, addDaysYmd } from "./time";
import { rupiah } from "./menu";
import { draftToRow, rowToOrder, type OrderRow } from "./data/mapping";
import type { Line, Order } from "./types";

const L = (o: Partial<Line> & Pick<Line, "kind">): Line => ({ id: Math.random().toString(36).slice(2), qty: 0, ...o });
function mk(p: Partial<Order> & { nomor: string }): Order {
  return { ...emptyDraft("2026-12-18", "Ulan"), id: p.nomor, status: "aktif", dibuat: "", diubah: "", nama: "A", jam: "09:00", items: [L({ kind: "SB", qty: 10 })], ...p };
}

test("harga satuan: SB 1800, SK 1200, L 2000", () => {
  assert.equal(lineTotal(L({ kind: "SB", qty: 100 })), 180000);
  assert.equal(lineTotal(L({ kind: "SK", qty: 100 })), 120000);
  assert.equal(lineTotal(L({ kind: "L", qty: 10 })), 20000);
});

test("pesan nominal dibulatkan ke atas", () => {
  const l = L({ kind: "SB", nominal: 400000 });
  assert.equal(lineQty(l), 223); // 400000/1800 = 222,2
  assert.equal(lineTotal(l), 400000);
  assert.equal(lineQty(L({ kind: "SK", nominal: 100000 })), 84); // 83,3
  assert.equal(lineQty(L({ kind: "L", nominal: 5000 })), 3);
});

test("sate lontong: paket baku dan produksi", () => {
  const sl = L({ kind: "SL", qty: 10, ukuran: "besar", satePerPorsi: 7, lontongPerPorsi: 1, hargaPorsi: 15000 });
  assert.equal(lineTotal(sl), 150000);
  assert.deepEqual(sumProduction([sl]), { besar: 70, kecil: 0, lontong: 10 });
  const slk = L({ kind: "SL", qty: 3, ukuran: "kecil", satePerPorsi: 7, lontongPerPorsi: 1, hargaPorsi: 10000 });
  assert.deepEqual(sumProduction([slk]), { besar: 0, kecil: 21, lontong: 3 });
});

test("SL custom: harga per porsi dihitung dari isi", () => {
  assert.equal(hargaSlPorsi("besar", 5, 1), 11000);
  assert.equal(hargaSlPorsi("kecil", 5, 1), 8000);
  assert.equal(hargaSlPorsi("besar", 10, 1.5), 21000);
  assert.equal(hargaSlPorsi("kecil", 8, 2), 13600);
  assert.equal(hargaSlPorsi("besar", 0, 2), 4000);
  assert.equal(hargaSlPorsi("kecil", 6, 0), 7200);
});

test("SL paket baku memakai harga paket, bukan hitungan isi", () => {
  assert.equal(hargaSlPorsi("besar", 7, 1), 15000); // hitungan isi 14600
  assert.equal(hargaSlPorsi("besar", 10, 1), 20000);
  assert.equal(hargaSlPorsi("kecil", 7, 1), 10000); // hitungan isi 10400
  assert.equal(hargaSlPorsi("kecil", 10, 1), 14000); // bukan paket
});

test("PO lama: harga per porsi tersimpan tetap dipakai", () => {
  const lama = L({ kind: "SL", qty: 3, ukuran: "besar", satePerPorsi: 6, lontongPerPorsi: 1, hargaPorsi: 12000 });
  assert.equal(lineTotal(lama), 36000); // tidak dihitung ulang jadi 12.800
  assert.match(describeLine(lama), /Rp12\.000\/porsi/);
  assert.equal(validateLine(lama), null);
});

test("SL tanpa harga tersimpan dihitung dari isi", () => {
  const l = L({ kind: "SL", qty: 2, ukuran: "besar", satePerPorsi: 5, lontongPerPorsi: 1 });
  assert.equal(lineTotal(l), 22000);
  assert.equal(validateLine(l), null);
});

test("SL: isi per porsi tetap divalidasi", () => {
  const sl = (s: number, k: number) => L({ kind: "SL", qty: 1, ukuran: "besar", satePerPorsi: s, lontongPerPorsi: k });
  assert.ok(validateLine(sl(-1, 1)));
  assert.ok(validateLine(sl(5, -1)));
  assert.ok(validateLine(sl(2.5, 1)));
  assert.ok(validateLine(sl(0, 0)));
  assert.equal(validateLine(sl(5, 1.5)), null);
});

test("isi dari nominal (untuk chat): jumlah sate dibulatkan ke atas", () => {
  assert.equal(satePerPorsiFromHarga("kecil", 10000, 1), 7); // 8000/1200 = 6,67
  assert.equal(satePerPorsiFromHarga("besar", 20000, 1), 10); // 18000/1800
  assert.equal(satePerPorsiFromHarga("besar", 1000, 1), 0);
});

test("total, DP, lunas, sisa (termasuk packing)", () => {
  const base = { items: [L({ kind: "SB", qty: 100 })], biayaPacking: 5000 };
  assert.equal(orderTotal(base), 185000);
  assert.equal(sisaBayar({ ...base, statusBayar: "belum", dp: 0 }), 185000);
  assert.equal(dibayar({ ...base, statusBayar: "dp", dp: 50000 }), 50000);
  assert.equal(sisaBayar({ ...base, statusBayar: "dp", dp: 50000 }), 135000);
  assert.equal(sisaBayar({ ...base, statusBayar: "lunas", dp: 0 }), 0);
});

test("urut berdasarkan tanggal lalu jam", () => {
  const a = mk({ nomor: "PO-001", tanggal: "2026-12-19", jam: "07:00" });
  const b = mk({ nomor: "PO-002", tanggal: "2026-12-18", jam: "16:00" });
  const c = mk({ nomor: "PO-003", tanggal: "2026-12-18", jam: "07:30" });
  assert.deepEqual(sortOrders([a, b, c]).map((o) => o.nomor), ["PO-003", "PO-002", "PO-001"]);
});

test("peringatan dobel: nama/HP sama, tanggal sama vs lain, abaikan batal & diri sendiri", () => {
  const ada = mk({ nomor: "PO-001", nama: "Bu Rina", hp: "0812-0000-0001" });
  const batal = mk({ nomor: "PO-002", nama: "Bu Rina", status: "batal" });
  const d = { ...emptyDraft("2026-12-18", "Ulan"), nama: "  bu  rina ", hp: "" };
  const r = findDuplicates(d, [ada, batal]);
  assert.equal(r.length, 1);
  assert.equal(r[0].level, "hari-sama");
  const lain = findDuplicates({ ...d, tanggal: "2026-12-20" }, [ada]);
  assert.equal(lain[0].level, "tanggal-lain");
  const hpSama = findDuplicates({ ...d, nama: "Orang lain", hp: "+62 812 0000 0001" }, [ada]);
  assert.equal(hpSama.length, 1);
  assert.equal(findDuplicates(d, [ada], "PO-001").length, 0);
  assert.equal(findDuplicates({ ...d, nama: "Budi" }, [ada]).length, 0);
});

test("validasi formulir", () => {
  const e = validateDraft(emptyDraft("2026-12-18"));
  assert.ok(hasErrors(e));
  assert.ok(e.nama && e.items && e.jam && e.diinputOleh);
  const ok = { ...emptyDraft("2026-12-18", "Ulan"), nama: "Budi", jam: "09:30", items: [L({ kind: "SB", qty: 5 })] };
  assert.ok(!hasErrors(validateDraft(ok)));
  assert.ok(validateDraft({ ...ok, cara: "antar" }).alamat);
  assert.ok(validateDraft({ ...ok, statusBayar: "dp", dp: 0, metode: "cash" }).dp);
  assert.ok(validateDraft({ ...ok, statusBayar: "dp", dp: 999999999, metode: "cash" }).dp);
  assert.ok(validateDraft({ ...ok, statusBayar: "lunas", metode: "" }).metode);
  assert.ok(validateDraft({ ...ok, jam: "25:00" }).jam);
});

test("validasi jumlah: kosong, nol, negatif, pecahan ditolak", () => {
  assert.ok(validateLine(L({ kind: "SB", qty: 0 })));
  assert.ok(validateLine(L({ kind: "SB", qty: -3 })));
  assert.ok(validateLine(L({ kind: "SB", qty: 2.5 })));
  assert.equal(validateLine(L({ kind: "SB", qty: 3 })), null);
  assert.ok(validateLine(L({ kind: "SB", nominal: 0 })));
  assert.ok(validateLine(L({ kind: "SL", qty: 1, hargaPorsi: 15000, satePerPorsi: 0, lontongPerPorsi: 0 })));
});

test("zona waktu WIB konsisten (tidak bergantung zona server)", () => {
  const t = wibInstant("2026-12-18", "05:00");
  assert.equal(t.toISOString(), "2026-12-17T22:00:00.000Z");
  assert.equal(ymdWib(new Date("2026-12-17T22:00:00Z")), "2026-12-18");
  assert.equal(addDaysYmd("2026-12-31", 1), "2027-01-01");
});

test("pengingat: H-1 jam 09.00, hari-H jam 05.00, 1 jam sebelum", () => {
  const o = mk({ nomor: "PO-001", tanggal: "2026-12-18", jam: "07:00" });
  const ev = buildEvents([o]);
  const at = (id: string) => ev.find((e) => e.id.startsWith(id))!.fireAt.toISOString();
  assert.equal(at("h1:"), wibInstant("2026-12-17", "09:00").toISOString());
  assert.equal(at("h:"), wibInstant("2026-12-18", "05:00").toISOString());
  assert.equal(at("jam:"), wibInstant("2026-12-18", "06:00").toISOString());
  // PO batal tidak memicu pengingat
  assert.equal(buildEvents([{ ...o, status: "batal" }]).length, 0);
});

test("dueEvents: hanya yang jatuh dalam jendela, ganti jam ikut berubah", () => {
  const o = mk({ nomor: "PO-001", tanggal: "2026-12-18", jam: "07:00" });
  assert.equal(dueEvents([o], wibInstant("2026-12-17", "09:03")).length, 1);
  assert.equal(dueEvents([o], wibInstant("2026-12-17", "09:10")).length, 0);
  assert.equal(dueEvents([o], wibInstant("2026-12-18", "06:02"))[0].kind, "jam");
  const moved = { ...o, jam: "10:00" };
  assert.equal(dueEvents([moved], wibInstant("2026-12-18", "06:02")).length, 0);
  assert.equal(dueEvents([moved], wibInstant("2026-12-18", "09:02")).length, 1);
});

test("pengingat dalam aplikasi + pembagian tab", () => {
  const today = mk({ nomor: "PO-001", tanggal: "2026-12-18", jam: "10:00" });
  const tomorrow = mk({ nomor: "PO-002", tanggal: "2026-12-19", jam: "08:00" });
  const now = wibInstant("2026-12-18", "09:30");
  const r = inAppReminders([today, tomorrow], now);
  assert.ok(r.some((x) => x.id.startsWith("jam:")), "PO 30 menit lagi");
  assert.ok(r.some((x) => x.id.startsWith("h:")));
  assert.ok(r.some((x) => x.id.startsWith("h1:")), "besok setelah 09.00");
  assert.equal(inAppReminders([tomorrow], wibInstant("2026-12-18", "08:00")).length, 0, "sebelum 09.00 belum tampil");
  assert.equal(tabOf(today, now), "hari-ini");
  assert.equal(tabOf(tomorrow, now), "besok");
  assert.equal(tabOf({ ...today, tanggal: "2026-12-17" }, now), "hari-ini");
  assert.equal(tabOf({ ...today, status: "batal" }, now), "riwayat");
  assert.equal(tabOf({ ...tomorrow, tanggal: "2026-12-25" }, now), "mendatang");
});

test("nomor PO berurutan dan rupiah", () => {
  assert.equal(nextNomor([]), "PO-001");
  assert.equal(nextNomor([{ nomor: "PO-009" }, { nomor: "PO-003" }]), "PO-010");
  assert.equal(rupiah(1234567), "Rp1.234.567");
});

test("jam layanan: hanya 05.00 sampai 21.00", () => {
  const ok = { ...emptyDraft("2026-12-18", "Ulan"), nama: "Budi", items: [L({ kind: "SB", qty: 5 })] };
  for (const j of ["05:00", "12:00", "12:01", "21:00"]) assert.ok(!validateDraft({ ...ok, jam: j }).jam, j);
  for (const j of ["04:59", "00:00", "21:01", "23:30"]) assert.ok(validateDraft({ ...ok, jam: j }).jam, j);
});

test("lontong per porsi boleh pecahan (1,5 atau 2)", () => {
  const sl = (k: number) => L({ kind: "SL", qty: 3, ukuran: "besar", satePerPorsi: 7, lontongPerPorsi: k, hargaPorsi: 17000 });
  assert.equal(validateLine(sl(1.5)), null);
  assert.equal(validateLine(sl(2)), null);
  assert.ok(validateLine(sl(-1)));
  assert.equal(sumProduction([sl(1.5)]).lontong, 4.5);
  assert.equal(fmtNum(22.5), "22,5");
  assert.equal(fmtNum(30), "30");
});

test("sesi lontong: <=12.00 godokan malam, >=12.01 godokan pagi", () => {
  assert.equal(sesiLontong("05:00"), "malam");
  assert.equal(sesiLontong("12:00"), "malam");
  assert.equal(sesiLontong("12:01"), "pagi");
  assert.equal(sesiLontong("21:00"), "pagi");
});

test("rekap harian: tusuk dan lontong per sesi, SL ikut dihitung", () => {
  const sl = L({ kind: "SL", qty: 10, ukuran: "besar", satePerPorsi: 7, lontongPerPorsi: 1.5, hargaPorsi: 17000 });
  const a = mk({ nomor: "PO-001", jam: "07:00", items: [L({ kind: "SB", qty: 200 }), L({ kind: "L", qty: 20 }), sl] });
  const b = mk({ nomor: "PO-002", jam: "14:00", items: [L({ kind: "SK", qty: 50 }), L({ kind: "L", qty: 6 })] });
  const r = rekapHari([a, b]);
  assert.deepEqual(r, { besar: 270, kecil: 50, lontong: 41, lontongMalam: 35, lontongPagi: 6 });
  const t = rekapText([a, b], true);
  assert.ok(t.includes("godok malam ini 35") && t.includes("godok besok pagi 6"), t);
  assert.ok(rekapText([a, b]).includes("sesi malam 35"));
});

test("pengingat H-1 memuat rekap lontong per sesi", () => {
  const a = mk({ nomor: "PO-001", tanggal: "2026-12-19", jam: "07:00", items: [L({ kind: "L", qty: 12 })] });
  const e = buildEvents([a]).find((x) => x.kind === "h1")!;
  assert.ok(e.body.includes("godok malam ini 12"), e.body);
});

const lain = (nama: string, harga: number, qty: number, satuan: Line["satuan"] = "porsi") => L({ kind: "LAIN", nama, harga, qty, satuan });

test("SBT Rp2.000 dan SKT Rp1.400, jumlah atau nominal (dibulatkan ke atas)", () => {
  assert.equal(lineTotal(L({ kind: "SBT", qty: 100 })), 200000);
  assert.equal(lineTotal(L({ kind: "SKT", qty: 100 })), 140000);
  assert.equal(lineQty(L({ kind: "SBT", nominal: 25000 })), 13); // 12,5
  assert.equal(lineQty(L({ kind: "SKT", nominal: 100000 })), 72); // 71,4
  assert.equal(lineTotal(L({ kind: "SKT", nominal: 100000 })), 100000);
  assert.equal(describeLine(L({ kind: "SBT", qty: 10 })), "Sate besar tanpa kulit 10");
  assert.equal(shortLine(L({ kind: "SKT", nominal: 100000 })), "SKT ≈72");
});

test("menu lain: total = jumlah x harga, tampil dengan namanya", () => {
  const l = lain("Tahu bacem", 3500, 4, "bungkus");
  assert.equal(lineTotal(l), 14000);
  assert.equal(describeLine(l), "Tahu bacem 4 bungkus (Rp3.500/bungkus)");
  assert.equal(shortLine(l), "Tahu bacem 4 bungkus");
  assert.equal(orderTotal({ items: [l, lain("Es teh", 3000, 2), L({ kind: "SB", qty: 1 })], biayaPacking: 1000 }), 22800);
});

test("menu lain: nama, harga, dan jumlah divalidasi", () => {
  assert.equal(validateLine(lain("Tahu", 3000, 2)), null);
  assert.ok(validateLine(lain("  ", 3000, 2)));
  assert.ok(validateLine(lain("Tahu", 0, 2)));
  assert.ok(validateLine(lain("Tahu", -1000, 2)));
  assert.ok(validateLine(lain("Tahu", 2500.5, 2)));
  assert.ok(validateLine(lain("Tahu", 3000, 0)));
  assert.ok(validateLine(lain("Tahu", 3000, 1.5)));
});

test("rekap: SBT, SKT, dan tiap menu lain berdiri sendiri, bukan lontong", () => {
  const a = mk({ nomor: "PO-001", jam: "07:00", items: [L({ kind: "SB", qty: 10 }), L({ kind: "SBT", qty: 5 }), L({ kind: "SK", qty: 8 }), L({ kind: "SKT", qty: 4 }), lain("Tahu bacem", 3000, 2), lain("Lontong sayur", 8000, 3)] });
  const b = mk({ nomor: "PO-002", jam: "14:00", items: [L({ kind: "SBT", qty: 1 }), lain(" tahu  bacem ", 3000, 5), lain("Tahu bacem", 1000, 7, "tusuk")] });
  assert.deepEqual(rekapHari([a, b]), {
    besar: 10,
    kecil: 8,
    lontong: 0,
    besarTanpaKulit: 6,
    kecilTanpaKulit: 4,
    lain: [
      { nama: "Tahu bacem", satuan: "porsi", qty: 7 },
      { nama: "Lontong sayur", satuan: "porsi", qty: 3 },
      { nama: "Tahu bacem", satuan: "tusuk", qty: 7 },
    ],
    lontongMalam: 0,
    lontongPagi: 0,
  });
  const teks = "SB 10 · SK 8 · SBT 6 · SKT 4 · Tahu bacem 7 porsi · Lontong sayur 3 porsi · Tahu bacem 7 tusuk";
  assert.equal(rekapText([a, b]), teks);
  assert.equal(prodText(sumOrdersProduction([a, b])), teks);
  assert.equal(a.items[4].qty, 2, "menjumlah tidak mengubah data PO");
});

test("pengingat memuat SBT, SKT, dan menu lain", () => {
  const o = mk({ nomor: "PO-001", tanggal: "2026-12-19", jam: "07:00", items: [L({ kind: "SBT", qty: 12 }), L({ kind: "SKT", qty: 3 }), lain("Es teh", 3000, 2, "bungkus")] });
  for (const e of buildEvents([o])) assert.ok(e.body.includes("SBT 12 · SKT 3 · Es teh 2 bungkus"), `${e.kind}: ${e.body}`);
});

test("menu baru dan PO lama utuh lewat jsonb items", () => {
  const lama: Line[] = [{ id: "a", kind: "SB", qty: 10 }, { id: "b", kind: "SK", qty: 10 }, { id: "c", kind: "L", qty: 2 }];
  assert.equal(orderTotal({ items: lama, biayaPacking: 0 }), 34000);
  assert.deepEqual(sumProduction(lama), { besar: 10, kecil: 10, lontong: 2 });
  const d = { ...emptyDraft("2026-12-18", "Ulan"), nama: "Budi Fiktif", jam: "09:00", items: [...lama, lain("Tahu bacem", 3500, 4)] };
  const row = { ...JSON.parse(JSON.stringify(draftToRow(d))), id: "x", seq: 1, status: "aktif", created_at: "", updated_at: "" } as OrderRow;
  assert.deepEqual(rowToOrder(row).items, d.items);
});

test("detail PO diambil: siapa dan di mana", () => {
  assert.equal(keteranganAmbil({ pelaksana: "", lokasiAmbil: "rumah" }), "Diambil pemesan sendiri, di rumah");
  assert.equal(keteranganAmbil({ pelaksana: "", lokasiAmbil: "warung" }), "Diambil pemesan sendiri, di warung");
  assert.equal(keteranganAmbil({ pelaksana: "Sopir Fiktif", lokasiAmbil: "rumah" }), "Diambil Sopir Fiktif, di rumah");
});
