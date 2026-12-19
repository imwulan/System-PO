import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

// Placeholder "ISI_DI_SINI" atau nilai kosong => otomatis pakai penyimpanan lokal (browser ini saja).
export const sharedMode = /^https?:\/\//.test(url) && key.length > 20 && !key.includes("ISI_DI_SINI");

let client: SupabaseClient | null = null;
/** Satu klien Supabase untuk data dan login. Hanya dipanggil bila sharedMode. */
export function getDb(): SupabaseClient {
  if (!client) client = createClient(url, key);
  return client;
}
