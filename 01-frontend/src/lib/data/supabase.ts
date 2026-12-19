import type { SupabaseClient } from "@supabase/supabase-js";
import { draftToRow, rowToOrder, type OrderRow } from "./mapping";
import type { OrderRepository } from "./types";

/** Adapter Supabase (kunci anon/publishable + login). Belum diuji terhadap database sungguhan. */
export function supabaseRepo(db: SupabaseClient): OrderRepository {
  const fail = (m: string, e: { message: string } | null): never => {
    throw new Error(`${m}: ${e?.message ?? "tidak diketahui"}`);
  };
  return {
    async list() {
      const { data, error } = await db.from("orders").select("*").order("tanggal").order("jam");
      if (error) fail("Gagal memuat pesanan", error);
      return ((data ?? []) as OrderRow[]).map(rowToOrder);
    },
    async create(draft) {
      const { data, error } = await db.from("orders").insert(draftToRow(draft)).select("*").single();
      if (error) fail("Gagal menyimpan pesanan", error);
      return rowToOrder(data as OrderRow);
    },
    async update(id, draft) {
      const { data, error } = await db
        .from("orders")
        .update({ ...draftToRow(draft), updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();
      if (error) fail("Gagal mengubah pesanan", error);
      return rowToOrder(data as OrderRow);
    },
    async setStatus(id, status) {
      const { data, error } = await db
        .from("orders")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();
      if (error) fail("Gagal mengubah status", error);
      return rowToOrder(data as OrderRow);
    },
  };
}
