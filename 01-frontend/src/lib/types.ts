export type Kind = "SB" | "SK" | "SBT" | "SKT" | "L" | "SL" | "LAIN";
export type Satuan = "tusuk" | "porsi" | "bungkus";
export type Ukuran = "besar" | "kecil";
export type Cara = "ambil" | "antar";
export type LokasiAmbil = "rumah" | "warung";
export type StatusBayar = "belum" | "dp" | "lunas";
export type Metode = "cash" | "qris" | "transfer";
export type Status = "aktif" | "selesai" | "batal";
export type Wadah = "kertas" | "craftbox" | "mika" | "styrofoam" | "thinwall";

/**
 * Satu baris pesanan.
 * - SB/SK/SBT/SKT/L: `qty` = jumlah. Jika `nominal` terisi, pesanan berdasarkan uang (mis. "400rb sate")
 *   dan jumlah dihitung otomatis (dibulatkan ke atas).
 * - LAIN (menu lain): `nama`, `harga` per satuan, `satuan`, dan `qty` diisi sendiri; total = qty x harga.
 * - SL (sate lontong): `qty` = jumlah porsi; isi per porsi diisi di baris; harga per porsi dari paket atau dihitung dari isi.
 */
export interface Line {
  id: string;
  kind: Kind;
  qty: number;
  nominal?: number;
  ukuran?: Ukuran;
  satePerPorsi?: number;
  lontongPerPorsi?: number;
  hargaPorsi?: number;
  nama?: string;
  harga?: number;
  satuan?: Satuan;
}

/** Isian formulir PO. */
export interface OrderDraft {
  nama: string;
  hp: string;
  items: Line[];
  tanggal: string; // YYYY-MM-DD (WIB)
  jam: string; // HH:MM (WIB)
  cara: Cara;
  lokasiAmbil: LokasiAmbil; // dipakai jika cara = ambil
  pelaksana: string; // yang mengambil (ambil) / yang mengantar (antar)
  alamat: string; // dipakai jika cara = antar
  wadah: Wadah;
  biayaPacking: number;
  statusBayar: StatusBayar;
  dp: number; // dipakai jika statusBayar = dp
  metode: Metode | "";
  diinputOleh: string;
  catatan: string;
}

export interface Order extends OrderDraft {
  id: string;
  nomor: string; // PO-001
  status: Status;
  dibuat: string; // ISO
  diubah: string; // ISO
}

export interface Production {
  besar: number; // tusuk sate besar
  kecil: number; // tusuk sate kecil
  lontong: number;
  // Hanya ada kalau isinya tidak nol, dan tidak pernah digabung ke angka di atas.
  besarTanpaKulit?: number; // tusuk SBT
  kecilTanpaKulit?: number; // tusuk SKT
  lain?: MenuLain[];
}

export interface MenuLain {
  nama: string;
  satuan: Satuan;
  qty: number;
}
