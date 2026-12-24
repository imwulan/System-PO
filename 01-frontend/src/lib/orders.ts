import { HARGA, NAMA_KIND, SL_PRESETS, rupiah } from "./menu";
import { addDaysYmd, fmtHm, hmToMin, JAM_SESI, minutesUntil, wibInstant, ymdWib } from "./time";
import type { Line, MenuLain, Order, OrderDraft, Production, Ukuran } from "./types";

/** Angka dengan koma desimal Indonesia, maksimal 2 desimal (22,5). */
export function fmtNum(n: number): string {
  return String(Math.round(n * 100) / 100).replace(".", ",");
}

export const uid = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/* ---------- Hitung baris pesanan ---------- */

const isNominal = (l: Line) => l.kind !== "SL" && l.kind !== "LAIN" && l.nominal != null && l.nominal > 0;

/** Nama yang tampil: nama ketikan sendiri untuk menu lain. */
export const namaLine = (l: Line): string => (l.kind === "LAIN" ? l.nama?.trim() || NAMA_KIND.LAIN : NAMA_KIND[l.kind]);

/** Jumlah tusuk/biji (SB/SK/SBT/SKT/L), porsi (SL), atau satuan menu lain. Pesanan nominal dibulatkan KE ATAS. */
export function lineQty(l: Line): number {
  if (l.kind === "SL" || l.kind === "LAIN") return l.qty;
  if (isNominal(l)) return Math.ceil((l.nominal as number) / HARGA[l.kind]);
  return l.qty;
}

export function lineTotal(l: Line): number {
  if (l.kind === "SL") return l.qty * hargaPorsiLine(l);
  if (l.kind === "LAIN") return l.qty * (l.harga ?? 0);
  if (isNominal(l)) return l.nominal as number;
  return l.qty * HARGA[l.kind];
}

/** Harga per porsi dari isinya. Isi yang sama persis dengan paket baku memakai harga paket. */
export function hargaSlPorsi(ukuran: Ukuran, sate: number, lontong: number): number {
  const paket = SL_PRESETS.find((p) => p.ukuran === ukuran && p.sate === sate && p.lontong === lontong);
  if (paket) return paket.harga;
  const unit = ukuran === "besar" ? HARGA.SB : HARGA.SK;
  return Math.round(sate * unit + lontong * HARGA.L);
}

/** Harga yang sudah tersimpan selalu dipakai (PO lama tidak berubah); kalau kosong, dihitung dari isi. */
export function hargaPorsiLine(l: Line): number {
  return l.hargaPorsi || hargaSlPorsi(l.ukuran ?? "besar", l.satePerPorsi ?? 0, l.lontongPerPorsi ?? 0);
}

/** Isi sate per porsi untuk nominal yang disebut di chat, dibulatkan ke atas. */
export function satePerPorsiFromHarga(ukuran: Ukuran, harga: number, lontong: number): number {
  const unit = ukuran === "besar" ? HARGA.SB : HARGA.SK;
  return Math.max(0, Math.ceil((harga - lontong * HARGA.L) / unit));
}

export function lineProduction(l: Line): Production {
  const q = lineQty(l);
  switch (l.kind) {
    case "SB":
      return { besar: q, kecil: 0, lontong: 0 };
    case "SK":
      return { besar: 0, kecil: q, lontong: 0 };
    case "SBT":
      return { besar: 0, kecil: 0, lontong: 0, besarTanpaKulit: q };
    case "SKT":
      return { besar: 0, kecil: 0, lontong: 0, kecilTanpaKulit: q };
    case "LAIN":
      return { besar: 0, kecil: 0, lontong: 0, lain: [{ nama: namaLine(l), satuan: l.satuan ?? "porsi", qty: q }] };
    case "L":
      return { besar: 0, kecil: 0, lontong: q };
    case "SL": {
      const sate = q * (l.satePerPorsi ?? 0);
      return {
        besar: l.ukuran === "kecil" ? 0 : sate,
        kecil: l.ukuran === "kecil" ? sate : 0,
        lontong: Math.round(q * (l.lontongPerPorsi ?? 0) * 100) / 100,
      };
    }
  }
}

/** Menu lain dijumlah hanya kalau nama DAN satuannya sama (huruf besar/kecil dan spasi diabaikan). */
function gabungLain(a: MenuLain[], b: MenuLain[]): MenuLain[] {
  const out = a.map((x) => ({ ...x }));
  for (const x of b) {
    const ada = out.find((y) => y.satuan === x.satuan && norm(y.nama) === norm(x.nama));
    if (ada) ada.qty += x.qty;
    else out.push({ ...x });
  }
  return out;
}

function tambahProduksi(a: Production, b: Production): Production {
  const r: Production = { besar: a.besar + b.besar, kecil: a.kecil + b.kecil, lontong: Math.round((a.lontong + b.lontong) * 100) / 100 };
  const sbt = (a.besarTanpaKulit ?? 0) + (b.besarTanpaKulit ?? 0);
  const skt = (a.kecilTanpaKulit ?? 0) + (b.kecilTanpaKulit ?? 0);
  const lain = gabungLain(a.lain ?? [], b.lain ?? []);
  if (sbt) r.besarTanpaKulit = sbt;
  if (skt) r.kecilTanpaKulit = skt;
  if (lain.length) r.lain = lain;
  return r;
}

export function sumProduction(items: Line[]): Production {
  return items.reduce<Production>((a, l) => tambahProduksi(a, lineProduction(l)), { besar: 0, kecil: 0, lontong: 0 });
}

/** Sate dan menu lain (tanpa lontong), satu bagian per baris rekap. */
function bagianProduksi(p: Production): string[] {
  const parts: string[] = [];
  if (p.besar) parts.push(`SB ${p.besar}`);
  if (p.kecil) parts.push(`SK ${p.kecil}`);
  if (p.besarTanpaKulit) parts.push(`SBT ${p.besarTanpaKulit}`);
  if (p.kecilTanpaKulit) parts.push(`SKT ${p.kecilTanpaKulit}`);
  for (const m of p.lain ?? []) parts.push(`${m.nama} ${m.qty} ${m.satuan}`);
  return parts;
}

export function prodText(p: Production): string {
  const parts = bagianProduksi(p);
  if (p.lontong) parts.push(`L ${fmtNum(p.lontong)}`);
  return parts.join(" · ") || "-";
}

/** Penjelasan lengkap satu baris (untuk detail). */
export function describeLine(l: Line): string {
  const q = lineQty(l);
  if (l.kind === "SL") {
    return `Sate lontong ${l.ukuran ?? "besar"} ${l.qty} porsi (${l.satePerPorsi ?? 0} sate + ${fmtNum(l.lontongPerPorsi ?? 0)} lontong, ${rupiah(hargaPorsiLine(l))}/porsi)`;
  }
  if (l.kind === "LAIN") return `${namaLine(l)} ${q} ${l.satuan ?? "porsi"} (${rupiah(l.harga ?? 0)}/${l.satuan ?? "porsi"})`;
  if (isNominal(l)) {
    const unit = l.kind === "L" ? "lontong" : "tusuk";
    return `${NAMA_KIND[l.kind]} ${rupiah(l.nominal as number)} (sekitar ${q} ${unit})`;
  }
  return `${NAMA_KIND[l.kind]} ${q}`;
}

/** Ringkas satu baris (untuk tiket). */
export function shortLine(l: Line): string {
  const q = lineQty(l);
  if (l.kind === "SL") return `SL ${l.ukuran ?? "besar"} ${l.qty}`;
  if (l.kind === "LAIN") return `${namaLine(l)} ${q} ${l.satuan ?? "porsi"}`;
  if (isNominal(l)) return `${l.kind} ≈${q}`;
  return `${l.kind} ${q}`;
}

/** Siapa yang ambil dan di mana (PO "Diambil"), untuk detail PO. */
export function keteranganAmbil(o: Pick<OrderDraft, "pelaksana" | "lokasiAmbil">): string {
  return `Diambil ${o.pelaksana || "pemesan sendiri"}, di ${o.lokasiAmbil === "rumah" ? "rumah" : "warung"}`;
}

/* ---------- Hitung pesanan ---------- */

export function orderSubtotal(o: Pick<OrderDraft, "items">): number {
  return o.items.reduce((s, l) => s + lineTotal(l), 0);
}

export function orderTotal(o: Pick<OrderDraft, "items" | "biayaPacking">): number {
  return orderSubtotal(o) + (o.biayaPacking || 0);
}

export function dibayar(o: Pick<OrderDraft, "items" | "biayaPacking" | "statusBayar" | "dp">): number {
  if (o.statusBayar === "lunas") return orderTotal(o);
  if (o.statusBayar === "dp") return Math.min(o.dp || 0, orderTotal(o));
  return 0;
}

export const sisaBayar = (o: Parameters<typeof dibayar>[0]) => orderTotal(o) - dibayar(o);

/* ---------- Rekap lontong dua sesi ---------- */

export type SesiLontong = "malam" | "pagi";

/** PO jam 05.00-12.00 memakai lontong godokan malam sebelumnya; 12.01-21.00 memakai godokan pagi. */
export function sesiLontong(jam: string): SesiLontong {
  return hmToMin(jam) <= hmToMin(JAM_SESI) ? "malam" : "pagi";
}

export interface RekapHari extends Production {
  lontongMalam: number;
  lontongPagi: number;
}

export function rekapHari(list: Pick<Order, "items" | "jam">[]): RekapHari {
  let malam = 0;
  let pagi = 0;
  for (const o of list) {
    const p = sumProduction(o.items);
    if (sesiLontong(o.jam) === "malam") malam += p.lontong;
    else pagi += p.lontong;
  }
  const f = (n: number) => Math.round(n * 100) / 100;
  return { ...sumProduction(list.flatMap((o) => o.items)), lontongMalam: f(malam), lontongPagi: f(pagi) };
}

/** Teks ringkas untuk pengingat. Untuk H-1, lontong dijelaskan sebagai godokan malam ini / besok pagi. */
export function rekapText(list: Pick<Order, "items" | "jam">[], h1 = false): string {
  const r = rekapHari(list);
  const sate = bagianProduksi(r).join(" · ");
  const lon =
    r.lontong > 0
      ? h1
        ? `Lontong ${fmtNum(r.lontong)}: godok malam ini ${fmtNum(r.lontongMalam)} (PO 05.00-12.00), godok besok pagi ${fmtNum(r.lontongPagi)} (PO 12.01-21.00)`
        : `Lontong ${fmtNum(r.lontong)}: sesi malam ${fmtNum(r.lontongMalam)} (05.00-12.00), sesi pagi ${fmtNum(r.lontongPagi)} (12.01-21.00)`
      : "";
  return [sate, lon].filter(Boolean).join(" · ") || "-";
}

/* ---------- Urutan & pengelompokan ---------- */

export const isAktif = (o: Order) => o.status === "aktif";

export function sortOrders<T extends Pick<Order, "tanggal" | "jam" | "nomor">>(list: T[]): T[] {
  return [...list].sort(
    (a, b) =>
      a.tanggal.localeCompare(b.tanggal) ||
      fmtHm(a.jam).localeCompare(fmtHm(b.jam)) ||
      a.nomor.localeCompare(b.nomor),
  );
}

export interface DayGroup {
  ymd: string;
  orders: Order[];
}

export function groupByDay(list: Order[]): DayGroup[] {
  const out: DayGroup[] = [];
  for (const o of list) {
    const last = out[out.length - 1];
    if (last && last.ymd === o.tanggal) last.orders.push(o);
    else out.push({ ymd: o.tanggal, orders: [o] });
  }
  return out;
}

export function sumOrdersProduction(list: Order[]): Production {
  return sumProduction(list.flatMap((o) => o.items));
}

export type TabKey = "hari-ini" | "besok" | "mendatang" | "riwayat";

/** Pembagian tab. PO aktif yang tanggalnya sudah lewat tetap tampil di "Hari ini" sebagai terlewat. */
export function tabOf(o: Order, now: Date): TabKey {
  const today = ymdWib(now);
  if (o.status !== "aktif") return "riwayat";
  if (o.tanggal <= today) return "hari-ini";
  if (o.tanggal === addDaysYmd(today, 1)) return "besok";
  return "mendatang";
}

/* ---------- Peringatan dobel ---------- */

export interface Duplicate {
  order: Order;
  level: "hari-sama" | "tanggal-lain";
  alasan: string;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const normHp = (s: string) => s.replace(/\D/g, "").replace(/^62/, "0");

/** PO aktif lain dengan nama/HP sama. Hari sama = kemungkinan besar dobel. */
export function findDuplicates(draft: OrderDraft, all: Order[], excludeId?: string): Duplicate[] {
  const nama = norm(draft.nama);
  const hp = normHp(draft.hp);
  if (!nama && !hp) return [];
  const res: Duplicate[] = [];
  for (const o of all) {
    if (o.id === excludeId || o.status !== "aktif") continue;
    const sameName = !!nama && norm(o.nama) === nama;
    const sameHp = hp.length >= 8 && normHp(o.hp) === hp;
    if (!sameName && !sameHp) continue;
    const alasan = sameHp && !sameName ? "nomor HP sama" : "nama sama";
    res.push({
      order: o,
      level: o.tanggal === draft.tanggal ? "hari-sama" : "tanggal-lain",
      alasan,
    });
  }
  return res.sort((a, b) => (a.level === b.level ? 0 : a.level === "hari-sama" ? -1 : 1));
}

/* ---------- Pencarian ---------- */

export function matchesQuery(o: Order, q: string): boolean {
  const s = norm(q);
  if (!s) return true;
  return [o.nama, o.hp, o.nomor, o.alamat, o.pelaksana, o.diinputOleh, o.catatan].some((f) => norm(f).includes(s));
}

/* ---------- Mulai ---------- */

export function pickupInstant(o: Pick<Order, "tanggal" | "jam">): Date {
  return wibInstant(o.tanggal, o.jam);
}

export function menitLagi(o: Pick<Order, "tanggal" | "jam">, now: Date): number {
  return minutesUntil(o.tanggal, o.jam, now);
}

export function emptyDraft(today: string, diinputOleh = ""): OrderDraft {
  return {
    nama: "",
    hp: "",
    items: [],
    tanggal: today,
    jam: "",
    cara: "ambil",
    lokasiAmbil: "warung",
    pelaksana: "",
    alamat: "",
    wadah: "kertas",
    biayaPacking: 0,
    statusBayar: "belum",
    dp: 0,
    metode: "",
    diinputOleh,
    catatan: "",
  };
}

export function nextNomor(existing: Pick<Order, "nomor">[]): string {
  const max = existing.reduce((m, o) => Math.max(m, Number(o.nomor.replace(/\D/g, "")) || 0), 0);
  return `PO-${String(max + 1).padStart(3, "0")}`;
}
