import type { Kind, Ukuran, Wadah } from "./types";

/** Harga satuan. */
export const HARGA = { SB: 1800, SK: 1200, SBT: 2000, SKT: 1400, L: 2000 } as const;

export const NAMA_KIND: Record<Kind, string> = {
  SB: "Sate besar",
  SK: "Sate kecil",
  SBT: "Sate besar tanpa kulit",
  SKT: "Sate kecil tanpa kulit",
  L: "Lontong",
  SL: "Sate lontong",
  LAIN: "Menu lain",
};

export interface SlPreset {
  ukuran: Ukuran;
  harga: number;
  sate: number;
  lontong: number;
}

/** Paket sate lontong yang sudah baku. Selain ini custom: harga dihitung dari isi (lihat hargaSlPorsi). */
export const SL_PRESETS: SlPreset[] = [
  { ukuran: "besar", harga: 15000, sate: 7, lontong: 1 },
  { ukuran: "besar", harga: 20000, sate: 10, lontong: 1 },
  { ukuran: "kecil", harga: 10000, sate: 7, lontong: 1 },
];

export const WADAH_LIST: { key: Wadah; label: string; biayaDefault: number }[] = [
  // Kertas bungkus gratis. Biaya lainnya belum diketahui: isi angka default di sini bila sudah tetap.
  { key: "kertas", label: "Kertas bungkus (gratis)", biayaDefault: 0 },
  { key: "craftbox", label: "Craft box", biayaDefault: 0 },
  { key: "mika", label: "Mika", biayaDefault: 0 },
  { key: "styrofoam", label: "Styrofoam", biayaDefault: 0 },
  { key: "thinwall", label: "Thinwall", biayaDefault: 0 },
];

export const wadahLabel = (w: Wadah) => WADAH_LIST.find((x) => x.key === w)?.label ?? w;

export function rupiah(n: number): string {
  const v = Math.round(n);
  const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${v < 0 ? "-" : ""}Rp${s}`;
}
