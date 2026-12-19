import { nextNomor, uid } from "../orders";
import type { Order, Status } from "../types";
import type { OrderRepository } from "./types";

export const LOCAL_KEY = "bf_po_v1";

function read(): Order[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as Order[]) : null;
  } catch {
    return null;
  }
}

function write(list: Order[]) {
  window.localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
}

function load(): Order[] {
  return read() ?? [];
}

export const localRepo: OrderRepository = {
  async list() {
    return load();
  },
  async create(draft) {
    const all = load();
    const now = new Date().toISOString();
    const o: Order = { ...draft, id: uid(), nomor: nextNomor(all), status: "aktif", dibuat: now, diubah: now };
    write([...all, o]);
    return o;
  },
  async update(id, draft) {
    const all = load();
    const i = all.findIndex((o) => o.id === id);
    if (i < 0) throw new Error("Pesanan tidak ditemukan");
    const o: Order = { ...all[i], ...draft, diubah: new Date().toISOString() };
    all[i] = o;
    write(all);
    return o;
  },
  async setStatus(id, status: Status) {
    const all = load();
    const i = all.findIndex((o) => o.id === id);
    if (i < 0) throw new Error("Pesanan tidak ditemukan");
    all[i] = { ...all[i], status, diubah: new Date().toISOString() };
    write(all);
    return all[i];
  },
  async clearAll() {
    write([]);
  },
};
