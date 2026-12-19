"use client";

import { useCallback, useEffect, useState } from "react";
import { repo, sharedMode } from "./data";
import { getDb } from "./data/client";
import { LOCAL_KEY } from "./data/local";
import type { Order } from "./types";

/** Memuat PO, polling tiap 5 detik, dan sinkron antar tab (mode lokal). */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setOrders(await repo.list());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat pesanan");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const poll = setInterval(refresh, 5000);
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_KEY) refresh();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);

  return { orders, loading, error, refresh };
}

export function useNow(intervalMs = 30000): Date {
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

const STAFF_KEY = "bf_staff_v1";
const LAST_KEY = "bf_last_inputter_v1";
const DEFAULT_STAFF = ["Ulan"];

function readStaff(): string[] {
  try {
    const raw = window.localStorage.getItem(STAFF_KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : null;
    return arr && arr.length ? arr : DEFAULT_STAFF;
  } catch {
    return DEFAULT_STAFF;
  }
}

/** Daftar nama keluarga/pegawai yang mencatat & mengantar. Disimpan di HP ini. */
export function useStaff() {
  const [staff, setStaff] = useState<string[]>(DEFAULT_STAFF);
  const [last, setLast] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setStaff(readStaff());
      setLast(window.localStorage.getItem(LAST_KEY) ?? "");
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const add = useCallback((name: string) => {
    const n = name.trim();
    if (!n) return;
    setStaff((cur) => {
      if (cur.some((x) => x.toLowerCase() === n.toLowerCase())) return cur;
      const next = [...cur, n];
      window.localStorage.setItem(STAFF_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const remember = useCallback((name: string) => {
    window.localStorage.setItem(LAST_KEY, name);
    setLast(name);
  }, []);

  return { staff, last, add, remember };
}

/** Status login. Mode lokal tidak butuh login. */
export function useSession(): { ready: boolean; email: string | null } {
  const [state, setState] = useState<{ ready: boolean; email: string | null }>({
    ready: !sharedMode,
    email: sharedMode ? null : "lokal",
  });
  useEffect(() => {
    if (!sharedMode) return;
    const db = getDb();
    let live = true;
    db.auth.getSession().then(({ data }) => {
      if (live) setState({ ready: true, email: data.session?.user.email ?? null });
    });
    const { data: sub } = db.auth.onAuthStateChange((_e, session) => {
      if (live) setState({ ready: true, email: session?.user.email ?? null });
    });
    return () => {
      live = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  return state;
}
