import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/server/supabaseAdmin";

/** Menyimpan langganan notifikasi HP. Butuh Supabase (kunci service_role di server). */
export async function POST(req: Request) {
  const db = supabaseAdmin();
  if (!db) return NextResponse.json({ error: "Server belum dikonfigurasi (Supabase)" }, { status: 503 });
  let body: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid" }, { status: 400 });
  }
  if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth || !/^https:\/\//.test(body.endpoint)) {
    return NextResponse.json({ error: "Langganan tidak valid" }, { status: 400 });
  }
  const { error } = await db
    .from("push_subscriptions")
    .upsert({ endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth }, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ error: "Gagal menyimpan" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
