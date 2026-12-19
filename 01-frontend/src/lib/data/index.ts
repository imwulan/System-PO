import { getDb, sharedMode } from "./client";
import { localRepo } from "./local";
import { supabaseRepo } from "./supabase";
import type { OrderRepository } from "./types";

export { sharedMode };

/** Satu-satunya pintu data untuk UI. Untuk integrasi backend tim, ganti/tambah adapter di sini. */
export const repo: OrderRepository = sharedMode ? supabaseRepo(getDb()) : localRepo;
