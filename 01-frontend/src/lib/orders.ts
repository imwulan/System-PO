import { HARGA, NAMA_KIND, SL_PRESETS, rupiah } from "./menu";
import { addDaysYmd, fmtHm, hmToMin, JAM_SESI, minutesUntil, wibInstant, ymdWib } from "./time";
import type { Line, Order, OrderDraft, Production, Ukuran } from "./types";

/** Angka dengan koma desimal Indonesia, maksimal 2 desimal (22,5). */
export function fmtNum(n: number): string {
  return String(Math.round(n * 100) / 100).replace(".", ",");
}

export const uid = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/* ---------- Hitung baris pesanan ---------- */

const isNominal = (l: Line) => l.kind !== "SL" && l.nominal != null && l.nominal > 0;

/** Jumlah tusuk/biji (SB/SK/L) atau porsi (SL). Pesanan nominal dibulatkan KE ATAS. */
export function lineQty(l: Line): number {
  if (l.kind === "SL") return l.qty;
  if (isNominal(l)) return Math.ceil((l.nominal as number) / HARGA[l.kind]);
  return l.qty;
}

export function lineTotal(l: Line): number {
  if (l.kind === "SL") return l.qty * hargaPorsiLine(l);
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

export function sumProduction(items: Line[]): Production {
  return items.reduce<Production>(
    (a, l) => {
      const p = lineProduction(l);
      return { besar: a.besar + p.besar, kecil: a.kecil + p.kecil, lontong: Math.round((a.lontong + p.lontong) * 100) / 100 };
    },
    { besar: 0, kecil: 0, lontong: 0 },
  );
}

export function prodText(p: Production): string {
  const parts: string[] = [];
  if (p.besar) parts.push(`SB ${p.besar}`);
  if (p.kecil) parts.push(`SK ${p.kecil}`);
  if (p.lontong) parts.push(`L ${fmtNum(p.lontong)}`);
  return parts.join(" · ") || "-";
}

/** Penjelasan lengkap satu baris (untuk detail). */
export function describeLine(l: Line): string {
  const q = lineQty(l);
  if (l.kind === "SL") {
    return `Sate lontong ${l.ukuran ?? "besar"} ${l.qty} porsi (${l.satePerPorsi ?? 0} sate + ${fmtNum(l.lontongPerPorsi ?? 0)} lontong, ${rupiah(hargaPorsiLine(l))}/porsi)`;
  }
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
  if (isNominal(l)) return `${l.kind} ≈${q}`;
  return `${l.kind} ${q}`;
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

export interface RekapHari {
  besar: number;
  kecil: number;
  lontong: number;
  lontongMalam: number;
  lontongPagi: number;
}

export function rekapHari(list: Pick<Order, "items" | "jam">[]): RekapHari {
  const r: RekapHari = { besar: 0, kecil: 0, lontong: 0, lontongMalam: 0, lontongPagi: 0 };
  for (const o of list) {
    const p = sumProduction(o.items);
    r.besar += p.besar;
    r.kecil += p.kecil;
    r.lontong += p.lontong;
    if (sesiLontong(o.jam) === "malam") r.lontongMalam += p.lontong;
    else r.lontongPagi += p.lontong;
  }
  const f = (n: number) => Math.round(n * 100) / 100;
  return { ...r, lontong: f(r.lontong), lontongMalam: f(r.lontongMalam), lontongPagi: f(r.lontongPagi) };
}

/** Teks ringkas untuk pengingat. Untuk H-1, lontong dijelaskan sebagai godokan malam ini / besok pagi. */
export function rekapText(list: Pick<Order, "items" | "jam">[], h1 = false): string {
  const r = rekapHari(list);
  const sate = [r.besar ? `SB ${r.besar}` : "", r.kecil ? `SK ${r.kecil}` : ""].filter(Boolean).join(" · ");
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
