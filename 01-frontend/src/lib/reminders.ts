import { fmtDay, fmtHm, addDaysYmd, wibInstant, ymdWib, minutesUntil } from "./time";
import { prodText, rekapText, sortOrders, sumOrdersProduction } from "./orders";
import type { Order } from "./types";

export type ReminderKind = "h1" | "h" | "jam";

export interface ReminderEvent {
  id: string; // stabil: dipakai agar tidak terkirim dua kali
  kind: ReminderKind;
  fireAt: Date;
  title: string;
  body: string;
  orderId?: string;
}

export const H1_HOUR = "09:00"; // H-1 jam 09.00
export const H_HOUR = "05:00"; // hari-H jam 05.00
export const JAM_BEFORE_MIN = 60; // 1 jam sebelum

function digest(list: Order[], h1 = false): string {
  const sorted = sortOrders(list);
  const names = sorted
    .slice(0, 4)
    .map((o) => `${fmtHm(o.jam)} ${o.nama}`)
    .join(", ");
  const more = sorted.length > 4 ? `, +${sorted.length - 4} lainnya` : "";
  return `${list.length} pesanan. ${rekapText(list, h1)}. ${names}${more}.`;
}

/** Semua pengingat dari PO aktif. Isi ringkasan dihitung dari data saat ini. */
export function buildEvents(orders: Order[]): ReminderEvent[] {
  const aktif = orders.filter((o) => o.status === "aktif");
  const dates = [...new Set(aktif.map((o) => o.tanggal))];
  const ev: ReminderEvent[] = [];
  for (const ymd of dates) {
    const day = aktif.filter((o) => o.tanggal === ymd);
    ev.push({
      id: `h1:${ymd}`,
      kind: "h1",
      fireAt: wibInstant(addDaysYmd(ymd, -1), H1_HOUR),
      title: `Besok (${fmtDay(ymd)}): ${day.length} pesanan`,
      body: digest(day, true),
    });
    ev.push({
      id: `h:${ymd}`,
      kind: "h",
      fireAt: wibInstant(ymd, H_HOUR),
      title: `Hari ini: ${day.length} pesanan`,
      body: digest(day),
    });
  }
  for (const o of aktif) {
    ev.push({
      id: `jam:${o.id}:${o.tanggal}T${fmtHm(o.jam)}`,
      kind: "jam",
      fireAt: new Date(wibInstant(o.tanggal, o.jam).getTime() - JAM_BEFORE_MIN * 60000),
      title: `1 jam lagi: ${o.nama} (${fmtHm(o.jam)})`,
      body: `${o.cara === "antar" ? "Antar" : "Ambil"} · ${prodText(sumOrdersProduction([o]))}`,
      orderId: o.id,
    });
  }
  return ev.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime());
}

/** Pengingat yang waktunya jatuh di (now - windowMin, now]. Dipakai pemanggil terjadwal (cron). */
export function dueEvents(orders: Order[], now: Date, windowMin = 6): ReminderEvent[] {
  const lo = now.getTime() - windowMin * 60000;
  return buildEvents(orders).filter((e) => e.fireAt.getTime() > lo && e.fireAt.getTime() <= now.getTime());
}

export interface InAppReminder {
  id: string;
  level: "info" | "urgent";
  title: string;
  body: string;
  orderId?: string;
}

/**
 * Pengingat yang tampil di dalam aplikasi saat dibuka (tanpa server):
 * ringkasan besok setelah 09.00 hari ini, ringkasan hari ini setelah 05.00, dan PO yang <= 1 jam lagi.
 */
export function inAppReminders(orders: Order[], now: Date): InAppReminder[] {
  const out: InAppReminder[] = [];
  const today = ymdWib(now);
  const tomorrow = addDaysYmd(today, 1);
  const aktif = orders.filter((o) => o.status === "aktif");

  const soon = sortOrders(aktif.filter((o) => {
    const m = minutesUntil(o.tanggal, o.jam, now);
    return m >= 0 && m <= JAM_BEFORE_MIN;
  }));
  for (const o of soon) {
    const m = minutesUntil(o.tanggal, o.jam, now);
    out.push({
      id: `jam:${o.id}`,
      level: "urgent",
      title: `${m} menit lagi: ${o.nama} (${fmtHm(o.jam)})`,
      body: `${o.cara === "antar" ? "Antar" : "Ambil"} · ${prodText(sumOrdersProduction([o]))}`,
      orderId: o.id,
    });
  }

  const todays = aktif.filter((o) => o.tanggal === today);
  if (todays.length && now.getTime() >= wibInstant(today, H_HOUR).getTime()) {
    out.push({ id: `h:${today}`, level: "info", title: `Hari ini: ${todays.length} pesanan`, body: digest(todays) });
  }
  const tomorrows = aktif.filter((o) => o.tanggal === tomorrow);
  if (tomorrows.length && now.getTime() >= wibInstant(today, H1_HOUR).getTime()) {
    out.push({
      id: `h1:${tomorrow}`,
      level: "info",
      title: `Besok (${fmtDay(tomorrow)}): ${tomorrows.length} pesanan`,
      body: digest(tomorrows, true),
    });
  }
  const overdue = aktif.filter((o) => minutesUntil(o.tanggal, o.jam, now) < -30);
  if (overdue.length) {
    out.push({
      id: "overdue",
      level: "urgent",
      title: `${overdue.length} pesanan sudah lewat waktunya tapi belum ditandai selesai`,
      body: sortOrders(overdue)
        .slice(0, 4)
        .map((o) => `${fmtHm(o.jam)} ${o.nama}`)
        .join(", "),
    });
  }
  return out;
}
