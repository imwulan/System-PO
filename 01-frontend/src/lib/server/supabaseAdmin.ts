import { createClient } from "@supabase/supabase-js";

/** Hanya untuk kode server (route API). Kunci service_role TIDAK boleh dipakai di browser. */
export function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
