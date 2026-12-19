/**
 * Membaca chat WhatsApp menjadi draf PO. Fungsi murni: tidak memakai jaringan, penyimpanan, atau jam sistem.
 *
 * Pola header ekspor WA, "atas nama"/"a.n", nomor HP (+62/0 dengan spasi/strip), jam "setengah",
 * singkatan sb/sk/sl/L, harga satuan "@1200 x 75", dan acuan "besok" dari tanggal pesan diadaptasi
 * dari 04-data-science/capstone_project_asah.py (pekerjaan Orisa).
 */
import { HARGA, SL_PRESETS, WADAH_LIST, rupiah } from "../menu";
import { hargaSlPorsi, satePerPorsiFromHarga } from "../orders";
import { addDaysYmd, dalamJamLayanan, isValidYmd } from "../time";
import type { Line, OrderDraft, Ukuran } from "../types";

export type JenisPesan = "baru" | "ubah" | "batal" | "lainnya";

export interface ParseResult {
  /** Hanya berisi kolom yang benar-benar terbaca (atau tebakan yang ditandai di `perluDicek`). */
  draft: Partial<OrderDraft>;
  /** Nama kolom OrderDraft yang ragu atau kosong. */
  perluDicek: string[];
  /** Baris chat yang tidak dipahami sama sekali. */
  tidakTerbaca: string[];
  jenisPesan: JenisPesan;
  /** Penjelasan per kolom (opsional, untuk ditampilkan). */
  alasan?: Partial<Record<string, string>>;
}

/* ---------- Kamus ---------- */

const BULAN: Record<string, number> = {
  januari: 1, jan: 1, februari: 2, feb: 2, pebruari: 2, maret: 3, mar: 3, april: 4, apr: 4, mei: 5,
  juni: 6, jun: 6, juli: 7, jul: 7, agustus: 8, agu: 8, agt: 8, ags: 8, aug: 8, september: 9, sep: 9, sept: 9,
  oktober: 10, okt: 10, oct: 10, november: 11, nov: 11, nop: 11, desember: 12, des: 12, dec: 12,
};
const HARI: Record<string, number> = { ahad: 0, senin: 1, selasa: 2, rabu: 3, kamis: 4, jumat: 5, "jum'at": 5, sabtu: 6 };
const ANGKA: Record<string, number> = { satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6, tujuh: 7, delapan: 8, sembilan: 9 };

/** Salah ketik dan singkatan yang sering muncul. Urutan penting. */
const EJAAN: [RegExp, string][] = [
  [/\b(?:stae|saet|satee|satr)\b/g, "sate"],
  [/\b(?:satenya|satene)\b/g, "sate"],
  [/\b(?:lontng|lotong|lontog|lonton|lontongnya|lontonge)\b/g, "lontong"],
  [/\b(?:bsr|bsar|gede|gedhe|besr)\b/g, "besar"],
  [/\b(?:kcl|kcil|kecl|cilik|kecik)\b/g, "kecil"],
  [/\b(?:tsk|tsuk|tusk|tsu|tuuk|tusukan|ts)\b/g, "tusuk"],
  [/\b(?:porsinya|prsi|porsii)\b/g, "porsi"],
  [/\b(?:bsk|bsok|besuk|bsuk|beso)\b/g, "besok"],
  [/\b(?:jm|pkl|pukul)\b/g, "jam"],
  [/\b(?:pgi|pg)\b/g, "pagi"],
  [/\b(?:psen|pesn|pesen|psn)\b/g, "pesan"],
  [/\b(?:rbu|rebu)\b/g, "ribu"],
  [/\bsb\b/g, "sate besar"],
  [/\bsk\b/g, "sate kecil"],
  [/\bsl\b/g, "sate lontong"],
  [/(?<!\d )\blontong sate\b/g, "sate lontong"],
  [/\bl(?=\s*[:=]?\s*\d)/g, "lontong"],
];

function normalisasi(baris: string): string {
  let t = baris.toLowerCase();
  for (const [re, ke] of EJAAN) t = t.replace(re, ke);
  // Angka kata: "lima puluh" -> 50, "sepuluh" -> 10, "seratus" -> 100.
  const satuan = Object.keys(ANGKA).join("|");
  t = t.replace(new RegExp(`\\b(${satuan}) puluh(?: (${satuan}))?\\b`, "g"), (_, a, b) => String(ANGKA[a] * 10 + (b ? ANGKA[b] : 0)));
  t = t.replace(new RegExp(`\\b(?:seratus|(${satuan}) ratus)\\b(?: (\\d{1,2})\\b)?`, "g"), (_, a, sisa) => String((a ? ANGKA[a] : 1) * 100 + Number(sisa ?? 0)));
  t = t.replace(/\bsepuluh\b/g, "10").replace(/\bsebelas\b/g, "11");
  t = t.replace(new RegExp(`\\b(${satuan})\\b`, "g"), (_, a) => String(ANGKA[a]));
  return t;
}

/* ---------- Header ekspor WhatsApp ---------- */

const TGL_H = String.raw`(\d{1,2})[/.](\d{1,2})[/.](\d{2,4})`;
const JAM_H = String.raw`\d{1,2}[.:]\d{2}(?:[.:]\d{2})?(?:\s*[APap]\.?[Mm]\.?)?`;
const HEADERS: { re: RegExp; tgl: [number, number, number]; nama: number; isi: number }[] = [
  // [18/12/26 08.01.12] Nama: isi  (iOS)
  { re: new RegExp(`^\\[${TGL_H},?\\s+${JAM_H}\\]\\s*([^:]+):\\s?(.*)$`), tgl: [1, 2, 3], nama: 4, isi: 5 },
  // [09.15, 18/12/2026] Nama: isi  (salin dari WhatsApp Web)
  { re: new RegExp(`^\\[${JAM_H},\\s*${TGL_H}\\]\\s*([^:]+):\\s?(.*)$`), tgl: [1, 2, 3], nama: 4, isi: 5 },
  // 18/12/26, 07.45 - Nama: isi  (Android)
  { re: new RegExp(`^${TGL_H},?\\s+${JAM_H}\\s+-\\s+([^:]+):\\s?(.*)$`), tgl: [1, 2, 3], nama: 4, isi: 5 },
];
const PENGIRIM_WARUNG = /sate|beringin|pak mail|warung|admin/i;

/** Tanggal header bisa hari/bulan atau bulan/hari: ambil yang valid, tidak di masa depan, maksimal 14 hari lalu. */
function tglHeader(a: number, b: number, c: number, today: string): string | null {
  const th = c < 100 ? 2000 + c : c;
  for (const [h, bl] of [[a, b], [b, a]]) {
    const s = ymd(th, bl, h);
    if (isValidYmd(s) && s <= today && s >= addDaysYmd(today, -14)) return s;
  }
  return null;
}

function bacaHeader(teks: string, today: string) {
  const baris: string[] = [];
  const pengirim: string[] = [];
  let acuan: string | null = null;
  let lewati = false;
  for (const mentah of teks.replace(/[\u200e\u200f\u202a-\u202e]/g, "").replace(/\u202f|\u00a0/g, " ").split(/\r?\n/)) {
    let isi = mentah.trim();
    for (const h of HEADERS) {
      const m = h.re.exec(isi);
      if (!m) continue;
      const nama = m[h.nama].trim().replace(/^~\s*/, "");
      lewati = PENGIRIM_WARUNG.test(nama); // balasan warung bukan bagian pesanan
      isi = m[h.isi].trim();
      if (!lewati) {
        if (!pengirim.includes(nama)) pengirim.push(nama);
        acuan = tglHeader(Number(m[h.tgl[0]]), Number(m[h.tgl[1]]), Number(m[h.tgl[2]]), today) ?? acuan;
      }
      break;
    }
    if (isi && !lewati && !/<media omitted>|<media tidak disertakan>|pesan ini (?:telah )?dihapus/i.test(isi)) baris.push(isi);
  }
  return { baris, pengirim, acuan };
}

/* ---------- Alat bantu ---------- */

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const dowOf = (s: string) => new Date(`${s}T00:00:00Z`).getUTCDay();

/** Teks kerja per baris. `ambil` mencatat bahwa baris itu terpakai dan menghapus bagian yang cocok. */
class Kerja {
  dipakai = new Set<number>();
  constructor(public baris: string[]) {}
  ambil(re: RegExp, f: (m: RegExpExecArray, i: number) => boolean | void) {
    this.baris = this.baris.map((t, i) => {
      const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
      let out = "";
      let akhir = 0;
      for (let m = g.exec(t); m; m = g.exec(t)) {
        if (f(m, i) === false) continue;
        this.dipakai.add(i);
        out += t.slice(akhir, m.index) + " | ";
        akhir = m.index + m[0].length;
      }
      return out + t.slice(akhir);
    });
  }
  cocok(re: RegExp): boolean {
    let ada = false;
    this.baris.forEach((t, i) => {
      if (re.test(t)) {
        ada = true;
        this.dipakai.add(i);
      }
    });
    return ada;
  }
}

/* ---------- Jenis pesan ---------- */

function jenisDari(t: string, adaItem: boolean): JenisPesan {
  if (/\b(?:batal|batalin|dibatalkan|batalkan|cancel|(?:gak|ga|gk|nggak|ngga|tidak|tdk|ndak) jadi (?:pesan|order|ambil|beli))/.test(t) || /\b(?:gak|ga|gk|nggak|ngga|tidak|tdk|ndak) jadi\s*(?:ya|kak|mas|mbak|bu|pak)?\s*$/m.test(t)) return "batal";
  const pesananLama = /\bpesanan(?:ku| saya| aku)?\b[^\n]{0,30}\b(?:tadi|kemarin|yang|yg)\b|\bpesanan(?:ku| saya| aku)\b/.test(t);
  const kataUbah = /\b(?:ubah|diubah|ganti|diganti|rubah|dirubah|revisi|dimajukan|dimundurkan|majuin|mundurin|reschedule|kurangi|dikurangi)\b/.test(t);
  const tambahDiAwal = /^\s*(?:(?:kak|mas|mbak|bu|pak|maaf)[ ,]+)*(?:(?:saya|aku) )?(?:mau |boleh |bisa )?(?:tambah|nambah)\b/.test(t);
  const gantiLama = /\b(?:kemarin|tadi)\b[^\n]*\bjadi\s*\d/.test(t) || /\b(?:gak|ga|gk|nggak|ngga|tidak|tdk|ndak) jadi (?:di)?(?:antar|ambil|kirim)/.test(t);
  if (kataUbah || tambahDiAwal || gantiLama || (pesananLama && /\b(?:tambah|nambah|jadi)\b/.test(t))) return "ubah";
  if (adaItem || /\b(?:pesan|order|booking)\b/.test(t)) return "baru";
  return "lainnya";
}

/* ---------- Isi sate lontong custom ---------- */

const N_SATE = String.raw`(?:\d{1,3} ?(?:tusuk|sate)(?: sate)?(?: (?:besar|kecil))?|(?:sate(?: besar| kecil)?|tusuk) \d{1,3}(?: tusuk)?)`;
const N_LONTONG = String.raw`(?:\d{1,2}(?:[.,]\d)? ?(?:biji |buah )?lontong|lontong \d{1,2}(?:[.,]\d)?(?![.,]?\d| ?(?:porsi|rb|ribu)))`;
const SAMBUNG = String.raw`\s*(?:[,+&]|dan|sama|sm)?\s*`;
const ISI = `(?:${N_SATE}(?:${SAMBUNG}${N_LONTONG})?|${N_LONTONG}${SAMBUNG}${N_SATE})`;
const PER_PORSI = String.raw`(?:per ?porsi|tiap porsi|se ?porsi|masing[- ]masing)`;
/** Isi dikenali kalau diawali "isi"/"per porsi", menempel pada "sate lontong", atau diakhiri "per porsi". */
const POLA_ISI = [
  new RegExp(String.raw`()(?:\b(?:isi(?:nya)?|${PER_PORSI})|@)\s*[:=(]?\s*(${ISI})(?:\s*\)?\s*${PER_PORSI})?`, "g"),
  new RegExp(String.raw`(sate lontong(?: besar| kecil)?)\s*[:=(]?\s*(${ISI})(?:\s*\)?\s*${PER_PORSI})?`, "g"),
  new RegExp(String.raw`()(${ISI})\s*\)?\s*${PER_PORSI}`, "g"),
];

/** Ganti isi per porsi dengan penanda `isiporsi_<sate>_<lontong|x>_<ukuran>` supaya tidak dibaca sebagai menu satuan. */
function tandaiIsi(baris: string, adaSl: boolean): string {
  let t = baris
    .replace(/\b(\d+) setengah(?= (?:biji |buah )?lontong)/g, "$1,5")
    .replace(/\bsetengah(?= (?:biji |buah )?lontong)/g, "0,5");
  for (const pola of POLA_ISI) {
    t = t.replace(pola, (semua: string, awal: string, isi: string, posisi: number, utuh: string) => {
      const klausa = `${utuh.slice(0, posisi).split(/[,;]/).pop()} ${awal}`;
      const lon = /(\d{1,2}(?:[.,]\d)?) ?(?:biji |buah )?lontong|lontong (\d{1,2}(?:[.,]\d)?)/.exec(isi);
      const tanpaLontong = lon ? isi.replace(lon[0], " ") : isi;
      const sate = /\d+/.exec(tanpaLontong)?.[0];
      // Tanpa lontong, "isi 10 tusuk" hanya dianggap isi porsi kalau pesannya memang soal sate lontong.
      if (!sate || (!lon && !(adaSl && /sate lontong|porsi/.test(klausa)))) return semua;
      const ukuran = /besar|kecil/.exec(isi)?.[0] ?? "";
      const lontong = lon ? (lon[1] ?? lon[2]).replace(",", ".") : "x";
      return `${awal} isiporsi_${sate}_${lontong}_${ukuran} `;
    });
  }
  return t;
}

/* ---------- Item ---------- */

type Kode = "SB" | "SK" | "SATE" | "L" | "SL" | "UK";
type Token =
  | { t: "kind"; k: Kode; ukuran?: Ukuran }
  | { t: "num"; n: number; unit?: "tusuk" | "porsi" | "biji" }
  | { t: "uang"; n: number; satuan: boolean }
  | { t: "isi"; sate: number; lontong?: number; ukuran?: Ukuran }
  | { t: "sep" }
  | { t: "lain"; w: string };

const TOKEN = new RegExp(
  [
    String.raw`(?<isi>isiporsi_(?<is>\d+)_(?<ik>x|\d+(?:\.\d)?)_(?<iu>besar|kecil)?)`,
    String.raw`(?<sl>sate\s+lontong(?:\s+(?:yang\s+|yg\s+)?(?<slu>besar|kecil))?|paket(?=\s*(?:rp\.?\s*)?\d+\s*(?:rb|ribu|k)\b))`,
    String.raw`(?<sate>sate(?:\s+(?:yang\s+|yg\s+)?(?<su>besar|kecil))?)`,
    String.raw`(?<lon>lontong)`,
    String.raw`(?<uk>besar|kecil)`,
    String.raw`(?<uang>(?<at>@\s*)?(?<rp>rp\.?\s*)?(?<un>\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*(?<us>(?:rb|ribu|rban|k|jt|juta)(?![a-z]))?)(?:\s*(?<unit>tusuk|porsi|biji|buah|pcs|bks|bungkus|box)(?![a-z]))?`,
    String.raw`(?<sep>[,;+&|]|\bdan\b|\bsama\b|\bsm\b|\bterus\b|\.(?=\s|$))`,
    String.raw`(?<lain>[a-z']+)`,
  ].join("|"),
  "g",
);
const PENGISI = new Set(["nya", "yang", "yg", "x", "sebanyak", "isi", "jumlah"]);

function tokenkan(t: string): Token[] {
  const out: Token[] = [];
  for (const m of t.matchAll(TOKEN)) {
    const g = m.groups!;
    if (g.isi) out.push({ t: "isi", sate: Number(g.is), lontong: g.ik === "x" ? undefined : Number(g.ik), ukuran: g.iu as Ukuran | undefined });
    else if (g.sl) out.push({ t: "kind", k: "SL", ukuran: g.slu as Ukuran | undefined });
    else if (g.sate) out.push({ t: "kind", k: g.su === "besar" ? "SB" : g.su === "kecil" ? "SK" : "SATE" });
    else if (g.lon) out.push({ t: "kind", k: "L" });
    else if (g.uk) out.push({ t: "kind", k: "UK", ukuran: g.uk as Ukuran });
    else if (g.un) {
      const ribuan = /^\d{1,3}(\.\d{3})+$/.test(g.un);
      let n = ribuan ? Number(g.un.replace(/\./g, "")) : Number(g.un.replace(",", "."));
      if (g.us) n *= g.us === "jt" || g.us === "juta" ? 1_000_000 : 1000;
      const uang = !g.unit && (!!g.rp || !!g.us || !!g.at || ribuan || n >= 1000);
      const unit = g.unit === "tusuk" ? "tusuk" : g.unit === "porsi" || g.unit === "bks" || g.unit === "bungkus" || g.unit === "box" ? "porsi" : g.unit ? "biji" : undefined;
      if (uang) out.push({ t: "uang", n: Math.round(n), satuan: !!g.at });
      else out.push({ t: "num", n, unit });
    } else if (g.sep) out.push({ t: "sep" });
    else out.push({ t: "lain", w: g.lain });
  }
  return out;
}

/** Angka tanpa satuan hanya dihitung kalau menempel pada nama menu (bukan nomor rumah, RT, dsb.). */
function menempel(tk: Token[], i: number): boolean {
  for (const arah of [-1, 1]) {
    for (let j = i + arah; j >= 0 && j < tk.length; j += arah) {
      const x = tk[j];
      if (x.t === "lain" && PENGISI.has(x.w)) continue;
      if (x.t === "kind" || (x.t === "uang" && x.satuan)) return true;
      break;
    }
  }
  return false;
}

interface Kumpul {
  k?: Kode;
  ukuran?: Ukuran;
  qty?: number;
  unit?: string;
  uang?: number;
  satuan?: number;
  isi?: { sate: number; lontong?: number };
}

function kumpulkanItem(tk: Token[]): Kumpul[] {
  const hasil: Kumpul[] = [];
  let c: Kumpul = {};
  const punyaIsi = () => c.qty != null || c.uang != null;
  const tutup = () => {
    if (c.k || punyaIsi()) hasil.push(c);
    c = {};
  };
  tk.forEach((x, i) => {
    if (x.t === "isi") {
      // "3 porsi, isi ..." setelah koma: isi milik sate lontong sebelumnya.
      const lalu = hasil[hasil.length - 1];
      const sasaran = !c.k && !punyaIsi() && lalu?.k === "SL" && !lalu.isi ? lalu : c;
      if (sasaran === c && c.isi) tutup();
      const s = sasaran === c ? c : sasaran;
      s.k = "SL";
      s.isi = { sate: x.sate, lontong: x.lontong };
      s.ukuran ??= x.ukuran;
    } else if (x.t === "sep") {
      if (c.k && punyaIsi()) tutup();
    } else if (x.t === "kind") {
      if (x.k === "UK") {
        // "besar"/"kecil" berdiri sendiri: ukuran untuk item yang belum jelas
        if (c.k === "SL" && !c.ukuran) c.ukuran = x.ukuran;
        else if (c.k === "SATE" || !c.k) c.k = x.ukuran === "besar" ? "SB" : "SK";
        else if (c.k !== "L") {
          tutup();
          c.k = x.ukuran === "besar" ? "SB" : "SK";
        }
        return;
      }
      // "porsi isi ... sate lontong": menu disebut sesudah isinya.
      if (c.k && !(c.isi && x.k === "SL")) tutup();
      c.k = x.k;
      c.ukuran = x.ukuran ?? c.ukuran;
    } else if (x.t === "num") {
      if (!x.unit && !menempel(tk, i)) return;
      // Angka kedua pada item yang sudah punya jumlah = awal item berikutnya.
      if (c.qty != null) tutup();
      else if (c.uang != null && c.k && c.k !== "SL") tutup();
      c.qty = x.n;
      c.unit = x.unit;
    } else if (x.t === "uang") {
      if (x.satuan) c.satuan = x.n;
      else {
        if (c.uang != null) tutup();
        c.uang = x.n;
      }
    }
  });
  tutup();

  // Gabungkan "sate besar" di satu baris dengan "50 tusuk" di baris lain.
  const out: Kumpul[] = [];
  for (const it of hasil) {
    const p = out[out.length - 1];
    const tanpaIsi = (a: Kumpul) => a.qty == null && a.uang == null;
    if (p && ((p.k && tanpaIsi(p) && !it.k) || (!p.k && !tanpaIsi(p) && it.k && tanpaIsi(it)))) {
      out[out.length - 1] = { ...p, ...Object.fromEntries(Object.entries(it).filter(([, v]) => v != null)) };
    } else out.push(it);
  }
  return out;
}

function jadiBaris(kumpul: Kumpul[], ragu: (alasan: string) => void): Line[] {
  const adaMenu = kumpul.some((c) => c.k);
  const lines: Line[] = [];
  for (const c of kumpul) {
    let k = c.k;
    if (!k) {
      // Jumlah/nominal tanpa nama menu hanya dipakai bila tidak ada menu lain sama sekali.
      if (adaMenu) {
        ragu("Ada jumlah yang tidak jelas untuk menu apa");
        continue;
      }
      k = c.unit === "porsi" ? "SL" : "SATE";
      ragu("Menu tidak disebut, cek jenisnya");
    }
    if (k === "SATE" && c.satuan === HARGA.SB) k = "SB";
    if (k === "SATE" && c.satuan === HARGA.SK) k = "SK";
    if (k === "SATE" && c.unit === "porsi") {
      k = "SL";
      ragu("\"Porsi\" sate dianggap sate lontong");
    }
    if (k === "SATE") {
      if (c.qty == null && c.uang == null) continue;
      k = "SB";
      ragu("Ukuran sate tidak disebut, diisi sate besar");
    }
    if (k === "UK") continue;
    const id = `wa-${lines.length + 1}`;

    if (k === "SL") {
      const disebut = c.uang ?? c.satuan;
      let ukuran: Ukuran = c.ukuran ?? "besar";
      let sate: number;
      let lontong: number;
      if (c.isi) {
        sate = c.isi.sate;
        lontong = c.isi.lontong ?? 1;
        if (!c.ukuran) ragu("Ukuran sate tidak disebut, dihitung sate besar");
        if (c.isi.lontong == null) ragu("Jumlah lontong per porsi tidak disebut, diisi 1");
      } else {
        const paket = SL_PRESETS.find((p) => (disebut == null || p.harga === disebut) && (c.ukuran ? p.ukuran === c.ukuran : disebut != null || p.ukuran === ukuran));
        if (paket) {
          ({ ukuran, sate, lontong } = paket);
          if (disebut == null) ragu("Harga paket sate lontong tidak disebut");
        } else {
          lontong = 1;
          sate = satePerPorsiFromHarga(ukuran, disebut ?? 0, lontong);
        }
      }
      const harga = hargaSlPorsi(ukuran, sate, lontong);
      if (disebut != null && disebut !== harga) ragu(`Disebut ${rupiah(disebut)}, dihitung ${sate} sate ${ukuran} + ${String(lontong).replace(".", ",")} lontong = ${rupiah(harga)} per porsi`);
      else if (!c.isi && !SL_PRESETS.some((p) => p.harga === harga && p.ukuran === ukuran)) ragu("Harga sate lontong di luar paket, cek isi per porsi");
      if (c.qty == null) ragu("Jumlah porsi tidak disebut");
      lines.push({ id, kind: "SL", qty: c.qty ?? 1, ukuran, hargaPorsi: harga, satePerPorsi: sate, lontongPerPorsi: lontong });
      continue;
    }

    if (c.qty != null) {
      if (c.unit === "porsi") ragu("Satuan \"porsi/bungkus\" pada menu satuan, cek jumlahnya");
      if (c.uang != null && c.uang !== c.qty * HARGA[k]) ragu("Jumlah dan nominal tidak cocok, dipakai jumlahnya");
      lines.push({ id, kind: k, qty: c.qty });
    } else if (c.uang != null) {
      lines.push({ id, kind: k, qty: 0, nominal: c.uang });
    } else {
      ragu("Ada menu tanpa jumlah");
      lines.push({ id, kind: k, qty: 0 });
    }
  }
  if (new Set(lines.map((l) => `${l.kind}${l.ukuran ?? ""}`)).size < lines.length) ragu("Menu yang sama muncul dua kali");
  return lines;
}

/* ---------- Utama ---------- */

const BATAS_ALAMAT =
  /\s*(?:[;!?\n]|\b(?:jam|pukul|jm|besok|bsk|lusa|hari ini|tgl|tanggal|atas nama|a\.n|a\/n|an\.|bayar|pembayaran|dp|lunas|transfer|tf|qris|cash|kirim|dikirim|antar|diantar|ambil|diambil|pakai|pake|wadah|ya+|terima ?kasih|makasih|trims|hp|no\.? ?(?:hp|wa)|wa)(?![a-z]))/i;
const STOP_NAMA = "belum|blm|sudah|sdh|udah|bayar|lunas|antar|diantar|ambil|diambil|jam|tgl|tanggal|sate|lontong|kecil|besar|yang|yg|dan|di|ke|pesan|pesen|minta|mau|kirim|nanti|besok|lusa|hari|dp|transfer|tf|cash|ya|untuk|utk|buat|batal|hp|wa|no|sb|sk|sl|senin|selasa|rabu|kamis|jumat|sabtu|minggu|kirim|diantar|jemput";

export function parseOrderText(teks: string, todayYmdWib: string): ParseResult {
  const { baris: asli, pengirim, acuan } = bacaHeader(teks, todayYmdWib);
  const draft: Partial<OrderDraft> = {};
  const alasan: Partial<Record<string, string>> = {};
  const ragu = (kolom: string, sebab: string) => {
    alasan[kolom] = alasan[kolom] ? (alasan[kolom]!.includes(sebab) ? alasan[kolom] : `${alasan[kolom]}; ${sebab}`) : sebab;
  };
  const hasil = (jenisPesan: JenisPesan, tidakTerbaca: string[]): ParseResult => ({
    draft,
    perluDicek: Object.keys(alasan),
    tidakTerbaca,
    jenisPesan,
    alasan,
  });
  if (asli.length === 0) return hasil("lainnya", []);

  const k = new Kerja([...asli]);

  /* Nomor HP (sebelum angka lain dibaca) */
  const hp: string[] = [];
  k.ambil(/(?:\b(?:no\.?\s*)?(?:hp|wa|telp|telepon)\b\.?\s*(?:saya)?\s*[:=]?\s*)?(?<![\d])(?:\+?\s?62|0)[\s.-]?8(?:[\s.-]?\d){7,11}(?!\d)/i, (m) => {
    const d = m[0].replace(/\D/g, "").replace(/^(?:62|0)?/, "0");
    if (!hp.includes(d)) hp.push(d);
  });

  /* Nama */
  const kataNama = `(?!(?:${STOP_NAMA})(?![a-z']))[a-z']+`;
  const reNama = String.raw`(?:\batas\s*nama\b|\ba\s?[./]\s?n\b\.?|\ban\.|^\s*nama\b)\s*[:=-]?\s*`;
  k.ambil(new RegExp(`${reNama}(${kataNama}(?:[ \\t]+${kataNama}){0,3})`, "i"), (m) => {
    draft.nama ??= m[1]
      .split(/\s+/)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
  });
  const nomorPengirim = pengirim.find((p) => /^\+?[\d\s().-]{8,}$/.test(p));
  if (nomorPengirim && !hp.length) hp.push(nomorPengirim.replace(/\D/g, "").replace(/^62/, "0"));
  if (!draft.nama) {
    const nama = pengirim.filter((p) => p !== nomorPengirim);
    if (nama.length) draft.nama = nama[0];
    if (nama.length > 1) ragu("nama", "Ada lebih dari satu pengirim di chat");
    if (!nama.length) ragu("nama", "Nama tidak disebut");
  }
  if (hp.length) draft.hp = hp[0];
  if (hp.length > 1) ragu("hp", "Ada dua nomor HP");

  /* Alamat (sebelum tanggal & jumlah supaya "Jl. 17 Agustus no 5" tidak salah baca) */
  k.baris = k.baris.map((t, i) => {
    const m = /\b(?:(?:di)?(?:antar|anter)(?:kan|in)?|(?:di)?kirim(?:kan|in)?)\s+(?:aja\s+|saja\s+)?ke\s+|\balamat(?:nya)?\s*(?:[:=]|di\b)?\s*/i.exec(t);
    if (!m) return t;
    const sisa = t.slice(m.index + m[0].length);
    const b = BATAS_ALAMAT.exec(sisa);
    const alamat = sisa.slice(0, b ? b.index : sisa.length).replace(/^[\s:,-]+|[\s.,-]+$/g, "");
    if (alamat.length < 3) return t;
    draft.alamat ??= alamat;
    draft.cara = "antar";
    k.dipakai.add(i);
    return `${t.slice(0, m.index)} | ${b ? sisa.slice(b.index) : ""}`;
  });

  k.baris = k.baris.map(normalisasi);
  const semua = () => k.baris.join("\n");
  const teksUtuh = asli.map(normalisasi).join("\n");

  /* Ambil atau antar */
  const TIDAK = String.raw`\b(?:tidak|tdk|gak|ga|gk|nggak|ngga|ndak|jangan|ga usah|gak usah)\s+(?:usah\s+|perlu\s+|jadi\s+)?`;
  k.ambil(new RegExp(`${TIDAK}(?:di)?(?:antar|anter|kirim)\\w*`), () => {});
  const antar = k.cocok(/\b(?:di)?(?:antar|anter)(?:kan|in)?\b|\bdikirim\b|\bkirim(?:kan|in)?\b(?!\s+(?:bukti|foto|rek|norek|no\b|nomor))|\bdelivery\b/) || draft.cara === "antar";
  const ambil = k.cocok(/\b(?:di)?ambil\b|\b(?:di)?jemput\b|\bpick ?up\b/);
  if (antar) draft.cara = "antar";
  else if (ambil) draft.cara = "ambil";
  if (antar && ambil) ragu("cara", "Ada kata antar dan ambil");
  if (!antar && !ambil) ragu("cara", "Tidak disebut, diisi diambil");
  if (antar && !draft.alamat) ragu("alamat", "Alamat tidak disebut");
  if (draft.cara === "ambil" && k.cocok(/\b(?:di|ke) rumah\b/)) draft.lokasiAmbil = "rumah";
  else if (draft.cara === "ambil" && k.cocok(/\bwarung\b/)) draft.lokasiAmbil = "warung";

  /* Tanggal */
  const ref = acuan ?? todayYmdWib;
  const tanggal: { v: string; kuat: number }[] = [];
  const tambahTgl = (v: string, kuat: number) => {
    if (!isValidYmd(v)) return ragu("tanggal", "Tanggal yang disebut tidak ada di kalender");
    tanggal.push({ v, kuat });
  };
  const tanpaTahun = (h: number, b: number, th?: string) => {
    let y = th ? Number(th.length === 2 ? `20${th}` : th) : Number(ref.slice(0, 4));
    if (!th && ymd(y, b, h) < ref) {
      y += 1;
      if (ymd(y, b, h) > addDaysYmd(ref, 180)) ragu("tanggal", "Tanggal sudah lewat, diisi tahun depan");
    }
    tambahTgl(ymd(y, b, h), 3);
  };
  k.ambil(new RegExp(`(?<![\\d.])(\\d{1,2})[ -]?(${Object.keys(BULAN).join("|")})\\b\\.?(?:\\s*(\\d{4}))?`), (m) => tanpaTahun(Number(m[1]), BULAN[m[2]], m[3]));
  k.ambil(/(?<![\d./])(\d{1,2})([/-])(\d{1,2})(?:\2(\d{2,4}))?(?![\d/])(?!\s*(?:porsi|lontong|kg))/, (m) => {
    if (Number(m[3]) > 12 || Number(m[1]) > 31 || (m[2] === "-" && !m[4])) return false;
    tanpaTahun(Number(m[1]), Number(m[3]), m[4]);
  });
  k.ambil(/\b(?:hari\s+)?(ahad|senin|selasa|rabu|kamis|jumat|jum'at|sabtu|(?<=hari )minggu|minggu(?=\s+(?:jam|pagi|siang|sore|malam|besok)))(\s+depan)?\b/, (m) => {
    const target = m[1] === "minggu" ? 0 : HARI[m[1]];
    let n = (target - dowOf(ref) + 7) % 7;
    if (n === 0) {
      n = 7;
      ragu("tanggal", "Hari yang disebut sama dengan hari ini, diisi minggu depan");
    }
    if (m[2]) ragu("tanggal", "\"Depan\" bisa berarti minggu ini atau berikutnya");
    tambahTgl(addDaysYmd(ref, n), 2);
  });
  k.ambil(/(?<!hari )\bminggu depan\b/, () => ragu("tanggal", "\"Minggu depan\" belum menunjuk tanggal"));
  k.ambil(/\b(hari ini|nanti(?= (?:siang|sore|malam))|besok|lusa)\b/, (m) => tambahTgl(addDaysYmd(ref, m[1] === "lusa" ? 2 : m[1] === "besok" ? 1 : 0), 1));
  k.ambil(/\b(?:tgl|tanggal)\.?\s*(\d{1,2})\b/, (m) => {
    const [y, b] = ref.split("-").map(Number);
    let s = ymd(y, b, Number(m[1]));
    if (s < ref) s = ymd(b === 12 ? y + 1 : y, (b % 12) + 1, Number(m[1]));
    ragu("tanggal", "Bulan tidak disebut");
    tambahTgl(s, 3);
  });
  if (tanggal.length) {
    const kuat = Math.max(...tanggal.map((x) => x.kuat));
    const pilih = tanggal.filter((x) => x.kuat === kuat);
    // Untuk "besok eh lusa" yang dipakai sebutan terakhir.
    draft.tanggal = kuat === 1 ? pilih.reduce((a, b) => (b.v > a.v ? b : a)).v : pilih[pilih.length - 1].v;
    if (new Set(tanggal.map((x) => x.v)).size > 1) ragu("tanggal", "Ada lebih dari satu tanggal");
    if (acuan && acuan !== todayYmdWib) ragu("tanggal", "Dihitung dari tanggal chat, bukan hari ini");
    if (draft.tanggal < todayYmdWib) ragu("tanggal", "Tanggal sudah lewat");
  } else ragu("tanggal", "Tanggal tidak disebut");

  /* Jam */
  const jam: { v: string; jadi: boolean }[] = [];
  const WAKTU = "pagi|siang|sore|malam";
  const tambahJam = (h: number, mi: number, waktu: string | undefined, jadi: boolean) => {
    if (h > 23 || mi > 59) return false;
    if (waktu === "malam" || waktu === "sore") h = h < 12 ? h + 12 : h;
    else if (waktu === "siang") h = h < 11 ? h + 12 : h;
    else if (waktu === "pagi") h = h === 12 ? 0 : h;
    else if (h >= 1 && h <= 8) {
      ragu("jam", "Pagi atau sore tidak disebut");
      if (h <= 4) h += 12;
    }
    jam.push({ v: `${pad(h)}:${pad(mi)}`, jadi });
  };
  const reJam = new RegExp(
    `(?:\\b(${WAKTU})\\s+)?(?:(jadi)\\s+)?\\bjam(?:nya)?\\s*[:=]?\\s*(setengah\\s*|stgh\\s*)?(\\d{1,2})(?:[.:](\\d{2}))?(?!\\d)(?:\\s*wib)?(?:\\s*(${WAKTU}))?`,
  );
  k.ambil(reJam, (m) => {
    let h = Number(m[4]);
    let mi = m[5] ? Number(m[5]) : 0;
    if (m[3]) {
      h -= 1;
      mi = 30;
    }
    return tambahJam(h, mi, m[6] ?? m[1], !!m[2] || /jadi\s*$/.test(m.input.slice(0, m.index)));
  });
  k.ambil(new RegExp(`(?<![\\d.,@]|rp\\.?\\s?)([01]?\\d|2[0-3])[.:]([0-5]\\d)(?![\\d.]|\\s*(?:rb|ribu|jt|k\\b))(?:\\s*wib)?(?:\\s*(${WAKTU}))?`), (m) =>
    tambahJam(Number(m[1]), Number(m[2]), m[3], false),
  );
  if (jam.length) {
    draft.jam = (jam.find((x) => x.jadi) ?? jam[0]).v;
    if (new Set(jam.map((x) => x.v)).size > 1) ragu("jam", "Ada lebih dari satu jam");
    if (!dalamJamLayanan(draft.jam)) ragu("jam", "Di luar jam layanan 05.00-21.00");
  } else ragu("jam", "Jam tidak disebut");

  /* Wadah */
  const WADAH: [string, RegExp][] = [
    ["mika", /\bmika\b/],
    ["styrofoam", /\b(?:styrofoam|sterofoam|sterofom|styrofom|stereofoam|gabus)\b/],
    ["craftbox", /\b(?:craft ?box|kraft ?box)\b/],
    ["thinwall", /\b(?:thinwall|tinwall)\b/],
    ["kertas", /\bkertas\b/],
  ];
  k.ambil(new RegExp(`${TIDAK}(?:pakai|pake)\\s+\\w+`), () => ragu("wadah", "Ada wadah yang ditolak pemesan"));
  const wadah = WADAH.filter(([, re]) => k.cocok(re)).map(([w]) => w);
  if (wadah.length) {
    const w = WADAH_LIST.find((x) => x.key === wadah[0])!;
    draft.wadah = w.key;
    draft.biayaPacking = w.biayaDefault;
    if (wadah.length > 1) ragu("wadah", "Ada lebih dari satu jenis wadah");
  }

  /* Pembayaran */
  if (k.cocok(/\bqris\b/)) draft.metode = "qris";
  else if (k.cocok(/\b(?:transfer|tf|trf|bca|bri|mandiri|bni)\b/)) draft.metode = "transfer";
  else if (k.cocok(/\b(?:cash|tunai|cod)\b/)) draft.metode = "cash";
  const belum = k.cocok(/\b(?:belum|blm)\s+(?:di)?(?:bayar|lunas|transfer|tf|dp)\b/);
  const nanti = k.cocok(/\b(?:bayar|lunas)\w*\s+(?:nanti|pas|waktu|saat)\b|\bnanti\s+(?:di)?(?:bayar|lunas)\w*/);
  const sudah = k.cocok(/\b(?:sudah|sdh|udah|uda|udh|wis)\s+(?:di)?(?:bayar|lunas|transfer|tf|trf)\b|\blunas\b/);
  let dp: number | undefined;
  const nilaiUang = (angka: string, satuan?: string) => {
    const n = /^\d{1,3}(\.\d{3})+$/.test(angka) ? Number(angka.replace(/\./g, "")) : Number(angka.replace(",", "."));
    return Math.round(n * (satuan === "jt" || satuan === "juta" ? 1_000_000 : satuan ? 1000 : 1));
  };
  const UANG = String.raw`(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d+(?:[.,]\d+)?)\s*((?:rb|ribu|k|jt|juta)(?![a-z]))?`;
  const BAYAR = String.raw`(?:\s+(?:sudah|sdh|udah))?(?:\s+(?:di)?(?:transfer|tf|trf|bayar))?`;
  let adaDp = false;
  k.ambil(new RegExp(`\\bdp\\b${BAYAR}\\s*[:=]?\\s*(?:${UANG})?`), (m) => {
    adaDp = true;
    if (m[1]) dp = nilaiUang(m[1], m[2]);
  });
  // "sudah transfer 100rb" tanpa kata DP/lunas: uang muka yang perlu dicek.
  let transferNominal: number | undefined;
  k.ambil(new RegExp(`\\b(?:transfer|tf|trf|bayar)\\b\\s*[:=]?\\s*${UANG}`), (m) => {
    const n = nilaiUang(m[1], m[2]);
    if (n < 1000) return false;
    transferNominal = n;
  });
  if (belum || (nanti && !adaDp)) {
    draft.statusBayar = "belum";
    if (nanti) ragu("statusBayar", "Bayar belakangan");
  } else if (adaDp) {
    draft.statusBayar = "dp";
    if (dp) draft.dp = dp;
    else ragu("dp", "Nominal DP tidak disebut");
  } else if (sudah) {
    draft.statusBayar = "lunas";
    if (transferNominal) ragu("statusBayar", "Cek apakah nominal transfer sudah sama dengan total");
  } else if (transferNominal) {
    draft.statusBayar = "dp";
    draft.dp = transferNominal;
    ragu("statusBayar", "Ada transfer tanpa keterangan DP/lunas");
  } else if (draft.metode) ragu("statusBayar", "Cara bayar disebut, belum jelas sudah dibayar atau belum");
  if (draft.statusBayar && draft.statusBayar !== "belum" && !draft.metode) ragu("metode", "Cara bayar tidak disebut");

  /* Catatan: permintaan khusus disalin apa adanya */
  const catatan: string[] = [];
  asli.forEach((t, i) => {
    const label = /^\s*(?:catatan(?: khusus)?|note)\s*[:=]\s*(.+)$/i.exec(t);
    if (label) catatan.push(label[1].trim());
    else if (/\b(?:pedas|bumbu\w*|sambal|kecap|kulit|gajih|lemak|matang|gosong|bawang|acar|dipisah|pisah)\b/i.test(t)) catatan.push(t);
    else return;
    k.dipakai.add(i);
    k.baris[i] = label ? "" : k.baris[i];
  });
  if (catatan.length) {
    draft.catatan = catatan.join(" | ");
    ragu("catatan", "Disalin dari chat");
  }

  /* Item (terakhir: tanggal, jam, nomor, alamat sudah diambil) */
  k.ambil(/\bongkir\b\D{0,10}\d[\d.]*\s*(?:rb|ribu|k\b)?/, () => {});
  const adaSl = k.baris.some((t) => /\bsate lontong\b/.test(t));
  k.baris = k.baris.map((t, i) => {
    const hasilIsi = tandaiIsi(t, adaSl);
    if (hasilIsi.includes("isiporsi_")) k.dipakai.add(i);
    return hasilIsi;
  });
  k.baris = k.baris.map((t) =>
    t
      .replace(/\bsetengah kodi\b/g, () => (ragu("items", "Kodi dihitung 20 tusuk"), "10 tusuk"))
      .replace(/\b(\d+) kodi\b/g, (_, n) => (ragu("items", "Kodi dihitung 20 tusuk"), `${Number(n) * 20} tusuk`))
      .replace(/\b(\d+) (?:bungkus|bks|porsi) (?:isi )(\d+)(?: tusuk)?\b/g, (_, a, b) => (ragu("items", `${a} bungkus isi ${b}, cek jumlahnya`), `${Number(a) * Number(b)} tusuk`))
      .replace(/\b(\d+) ?(?:rb|ribu) ?an (\d+) (?:bungkus|bks|porsi)\b/g, (_, a, b) => (ragu("items", `${b} bungkus @ ${a} ribu, dijumlahkan`), `${Number(a) * Number(b)} ribu`)),
  );
  const kumpul = kumpulkanItem(tokenkan(k.baris.join(" ; ")));
  const items = jadiBaris(kumpul, (s) => ragu("items", s));
  if (items.length) draft.items = items;
  else ragu("items", "Pesanan tidak terbaca");
  k.baris.forEach((t, i) => {
    if (/\b(?:sate|lontong|tusuk|porsi)\b/.test(t)) k.dipakai.add(i);
  });

  const jenis = jenisDari(teksUtuh || semua(), items.length > 0);
  const BASA_BASI = /^(?:\W|\b(?:halo|hallo|hai|hi|assalamu'?alaikum|wr|wb|selamat|pagi|siang|sore|malam|kak|kakak|mas|mbak|mba|bu|ibu|pak|bapak|min|admin|mau|pesan|order|ya+|yaa|dong|nggih|terima ?kasih|makasih|trims|tks|permisi|maaf|bisa|format)\b)*$/;
  const tidakTerbaca = asli.filter((t, i) => !k.dipakai.has(i) && !BASA_BASI.test(normalisasi(t)));
  return hasil(jenis, tidakTerbaca);
}
