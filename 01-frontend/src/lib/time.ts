// Semua tanggal/jam PO dihitung dalam WIB (UTC+7) agar server (UTC) dan HP sama hasilnya.
export const WIB_OFFSET_MIN = 7 * 60;
const pad = (n: number) => String(n).padStart(2, "0");

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function wibParts(d: Date) {
  const s = new Date(d.getTime() + WIB_OFFSET_MIN * 60000);
  return {
    y: s.getUTCFullYear(),
    m: s.getUTCMonth() + 1,
    d: s.getUTCDate(),
    h: s.getUTCHours(),
    mi: s.getUTCMinutes(),
    dow: s.getUTCDay(),
  };
}

export function ymdWib(d: Date): string {
  const p = wibParts(d);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

export function hmWib(d: Date): string {
  const p = wibParts(d);
  return `${pad(p.h)}:${pad(p.mi)}`;
}

export function addDaysYmd(ymd: string, n: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** Saat sebenarnya (UTC instant) dari tanggal+jam WIB. */
export function wibInstant(ymd: string, hm: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  const [h, mi] = hm.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, h, mi) - WIB_OFFSET_MIN * 60000);
}

export function minutesUntil(ymd: string, hm: string, now: Date): number {
  return Math.round((wibInstant(ymd, hm).getTime() - now.getTime()) / 60000);
}

export function isValidYmd(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const t = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return ymdFromUtc(t) === s;
}
const ymdFromUtc = (t: Date) => `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;

export function isValidHm(s: string): boolean {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  return !!m && Number(m[1]) <= 23 && Number(m[2]) <= 59;
}

export function normHm(s: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  return m ? `${pad(Number(m[1]))}:${m[2]}` : s;
}

export function fmtHm(hm: string): string {
  return normHm(hm).replace(":", ".");
}

/** "Kamis, 18 Des" */
export function fmtDay(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${HARI[dow]}, ${d} ${BULAN[m - 1]}`;
}

export function dayLabel(ymd: string, today: string): string {
  if (ymd === today) return "Hari ini";
  if (ymd === addDaysYmd(today, 1)) return "Besok";
  if (ymd === addDaysYmd(today, -1)) return "Kemarin";
  return fmtDay(ymd);
}

/** Jam layanan: PO hanya diterima untuk ambil/antar antara 05.00 dan 21.00. */
export const JAM_BUKA = "05:00";
export const JAM_TUTUP = "21:00";
/** Batas sesi lontong: sampai 12.00 = godokan malam sebelumnya; setelah 12.00 = godokan pagi. */
export const JAM_SESI = "12:00";

export function hmToMin(hm: string): number {
  const [h, m] = normHm(hm).split(":").map(Number);
  return h * 60 + m;
}

export const dalamJamLayanan = (hm: string) => hmToMin(hm) >= hmToMin(JAM_BUKA) && hmToMin(hm) <= hmToMin(JAM_TUTUP);
