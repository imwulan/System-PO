import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { rowToOrder, type OrderRow } from "@/lib/data/mapping";
import { dueEvents } from "@/lib/reminders";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";

/**
 * Dipanggil penjadwal eksternal tiap 5 menit (lihat docs/integrasi.md), dengan
 *   Authorization: Bearer <CRON_SECRET>   (atau ?key=<CRON_SECRET>)
 * Mengirim pengingat yang jatuh tempo dalam 6 menit terakhir, sekali saja per id (tabel sent_reminders).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const url = new URL(req.url);
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? url.searchParams.get("key");
  if (!secret || given !== secret) return NextResponse.json({ error: "Tidak diizinkan" }, { status: 401 });

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT ?? "mailto:admin@example.com";
  const db = supabaseAdmin();
  if (!pub || !priv || !db) return NextResponse.json({ error: "VAPID/Supabase belum dikonfigurasi" }, { status: 503 });
  webpush.setVapidDetails(subject, pub, priv);

  const { data: rows, error } = await db.from("orders").select("*").eq("status", "aktif");
  if (error) return NextResponse.json({ error: "Gagal membaca pesanan" }, { status: 500 });
  const events = dueEvents(((rows ?? []) as OrderRow[]).map(rowToOrder), new Date(), 6);
  if (events.length === 0) return NextResponse.json({ due: 0, sent: 0 });

  const { data: already } = await db.from("sent_reminders").select("event_id").in("event_id", events.map((e) => e.id));
  const done = new Set((already ?? []).map((r: { event_id: string }) => r.event_id));
  const fresh = events.filter((e) => !done.has(e.id));
  if (fresh.length === 0) return NextResponse.json({ due: events.length, sent: 0 });

  const { data: subs } = await db.from("push_subscriptions").select("endpoint,p256dh,auth");
  let sent = 0;
  const dead: string[] = [];
  for (const e of fresh) {
    const payload = JSON.stringify({ title: e.title, body: e.body, tag: e.id, url: "/" });
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
        sent++;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) dead.push(s.endpoint);
      }
    }
    await db.from("sent_reminders").upsert({ event_id: e.id }, { onConflict: "event_id" });
  }
  if (dead.length) await db.from("push_subscriptions").delete().in("endpoint", dead);
  return NextResponse.json({ due: events.length, fresh: fresh.length, sent, removed: dead.length });
}
