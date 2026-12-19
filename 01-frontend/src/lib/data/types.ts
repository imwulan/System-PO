import type { Order, OrderDraft, Status } from "../types";

/** UI hanya bicara lewat antarmuka ini. Ganti isi adapter, UI tidak berubah. */
export interface OrderRepository {
  list(): Promise<Order[]>;
  create(draft: OrderDraft): Promise<Order>;
  update(id: string, draft: OrderDraft): Promise<Order>;
  setStatus(id: string, status: Status): Promise<Order>;
  /** Hanya mode lokal: hapus semua data. */
  clearAll?(): Promise<void>;
}
