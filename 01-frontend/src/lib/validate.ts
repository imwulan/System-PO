import { dalamJamLayanan, isValidHm, isValidYmd } from "./time";
import { orderTotal } from "./orders";
import type { Line, OrderDraft } from "./types";

export const MSG = {
  nama: "Nama pemesan wajib diisi",
  items: "Tambahkan minimal satu pesanan",
  qty: "Jumlah harus bilangan bulat lebih dari 0",
  nominal: "Nominal harus lebih dari 0",
  slIsi: "Isi per porsi tidak boleh negatif dan tidak boleh kosong semua",
  namaMenu: "Nama menu wajib diisi",
  harga: "Harga per satuan harus bilangan bulat lebih dari 0",
  tanggal: "Tanggal ambil/antar wajib diisi",
  jam: "Jam wajib diisi dengan format HH:MM (contoh 09:30)",
  jamLuar: "Pesanan hanya diterima untuk jam 05.00 sampai 21.00",
  alamat: "Alamat pengantaran wajib diisi",
  pelaksanaAntar: "Isi siapa yang mengantar",
  dp: "Nominal DP harus lebih dari 0 dan tidak melebihi total",
  metode: "Pilih cara bayar (cash / QRIS / transfer)",
  diinputOleh: "Pilih siapa yang mencatat pesanan ini",
  packing: "Biaya packing tidak boleh negatif",
};

const isInt = (n: number) => Number.isInteger(n);

export function validateLine(l: Line): string | null {
  if (l.kind === "SL") {
    if (!isInt(l.qty) || l.qty < 1) return MSG.qty;
    const s = l.satePerPorsi ?? 0;
    const k = l.lontongPerPorsi ?? 0;
    if (!isInt(s) || !Number.isFinite(k) || s < 0 || k < 0 || s + k === 0) return MSG.slIsi;
    return null;
  }
  if (l.kind === "LAIN") {
    if (!l.nama?.trim()) return MSG.namaMenu;
    if (!isInt(l.harga ?? 0) || (l.harga ?? 0) < 1) return MSG.harga;
    return isInt(l.qty) && l.qty >= 1 ? null : MSG.qty;
  }
  if (l.nominal != null) return l.nominal >= 1 ? null : MSG.nominal;
  return isInt(l.qty) && l.qty >= 1 ? null : MSG.qty;
}

export interface DraftErrors {
  nama?: string;
  items?: string;
  lines: Record<string, string>;
  tanggal?: string;
  jam?: string;
  alamat?: string;
  pelaksana?: string;
  dp?: string;
  metode?: string;
  diinputOleh?: string;
  packing?: string;
}

export function validateDraft(d: OrderDraft): DraftErrors {
  const e: DraftErrors = { lines: {} };
  if (d.nama.trim() === "") e.nama = MSG.nama;
  if (d.items.length === 0) e.items = MSG.items;
  for (const l of d.items) {
    const m = validateLine(l);
    if (m) e.lines[l.id] = m;
  }
  if (!isValidYmd(d.tanggal)) e.tanggal = MSG.tanggal;
  if (!isValidHm(d.jam)) e.jam = MSG.jam;
  else if (!dalamJamLayanan(d.jam)) e.jam = MSG.jamLuar;
  if (d.cara === "antar") {
    if (d.alamat.trim() === "") e.alamat = MSG.alamat;
    if (d.pelaksana.trim() === "") e.pelaksana = MSG.pelaksanaAntar;
  }
  if (d.biayaPacking < 0) e.packing = MSG.packing;
  if (d.statusBayar === "dp") {
    if (!(d.dp > 0) || d.dp > orderTotal(d)) e.dp = MSG.dp;
  }
  if (d.statusBayar !== "belum" && d.metode === "") e.metode = MSG.metode;
  if (d.diinputOleh.trim() === "") e.diinputOleh = MSG.diinputOleh;
  return e;
}

export const hasErrors = (e: DraftErrors) =>
  Object.keys(e.lines).length > 0 || Object.entries(e).some(([k, v]) => k !== "lines" && !!v);
