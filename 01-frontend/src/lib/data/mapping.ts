import type { Line, Order, OrderDraft } from "../types";

/** Bentuk baris tabel Postgres `orders` (lihat supabase/schema.sql). */
export interface OrderRow {
  id: string;
  seq: number;
  nama: string;
  hp: string;
  items: Line[];
  tanggal: string;
  jam: string;
  cara: string;
  lokasi_ambil: string;
  pelaksana: string;
  alamat: string;
  wadah: string;
  biaya_packing: number;
  status_bayar: string;
  dp: number;
  metode: string;
  diinput_oleh: string;
  catatan: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export function rowToOrder(r: OrderRow): Order {
  return {
    id: r.id,
    nomor: `PO-${String(r.seq).padStart(3, "0")}`,
    nama: r.nama,
    hp: r.hp ?? "",
    items: r.items ?? [],
    tanggal: r.tanggal,
    jam: String(r.jam).slice(0, 5),
    cara: r.cara as Order["cara"],
    lokasiAmbil: r.lokasi_ambil as Order["lokasiAmbil"],
    pelaksana: r.pelaksana ?? "",
    alamat: r.alamat ?? "",
    wadah: r.wadah as Order["wadah"],
    biayaPacking: r.biaya_packing ?? 0,
    statusBayar: r.status_bayar as Order["statusBayar"],
    dp: r.dp ?? 0,
    metode: (r.metode ?? "") as Order["metode"],
    diinputOleh: r.diinput_oleh ?? "",
    catatan: r.catatan ?? "",
    status: r.status as Order["status"],
    dibuat: r.created_at,
    diubah: r.updated_at,
  };
}

export function draftToRow(d: OrderDraft) {
  return {
    nama: d.nama.trim(),
    hp: d.hp.trim(),
    items: d.items,
    tanggal: d.tanggal,
    jam: d.jam,
    cara: d.cara,
    lokasi_ambil: d.lokasiAmbil,
    pelaksana: d.pelaksana.trim(),
    alamat: d.alamat.trim(),
    wadah: d.wadah,
    biaya_packing: d.biayaPacking,
    status_bayar: d.statusBayar,
    dp: d.dp,
    metode: d.metode,
    diinput_oleh: d.diinputOleh.trim(),
    catatan: d.catatan.trim(),
  };
}
