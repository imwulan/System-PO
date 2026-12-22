"use client";

import { useCallback, useMemo, useState } from "react";
import { repo, sharedMode } from "@/lib/data";
import { getDb } from "@/lib/data/client";
import { useNow, useOrders, useSession, useStaff } from "@/lib/hooks";
import { fmtNum, groupByDay, matchesQuery, rekapHari, sortOrders, tabOf, type TabKey } from "@/lib/orders";
import { inAppReminders } from "@/lib/reminders";
import { dayLabel, fmtDay, ymdWib } from "@/lib/time";
import type { Order, OrderDraft, Status } from "@/lib/types";
import { LoginScreen } from "./LoginScreen";
import { OrderDetail } from "./OrderDetail";
import { OrderForm } from "./OrderForm";
import { OrderTicket } from "./OrderTicket";
import { PasteSheet, type Imported } from "./PasteSheet";
import { ReminderPanel } from "./ReminderPanel";
import { Galat, Kosong, Memuat } from "./States";
import { IconBell, IconPlus, IconSearch, IconTempel, btn, cx } from "./ui";

type Sheetstate = { type: "none" } | { type: "form"; id?: string; imported?: Imported } | { type: "paste" } | { type: "detail"; id: string } | { type: "reminder" };

const TABS: { key: TabKey; label: string }[] = [
  { key: "hari-ini", label: "Hari ini" },
  { key: "besok", label: "Besok" },
  { key: "mendatang", label: "Mendatang" },
  { key: "riwayat", label: "Riwayat" },
];

export function PoApp() {
  const session = useSession();
  if (!session.ready) return <Memuat />;
  if (!session.email) return <LoginScreen />;
  return <PoMain onLogout={sharedMode ? () => void getDb().auth.signOut() : undefined} />;
}

function PoMain({ onLogout }: { onLogout?: () => void }) {
  const { orders, loading, error, refresh } = useOrders();
  const now = useNow();
  const staff = useStaff();
  const [tab, setTab] = useState<TabKey>("hari-ini");
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<Sheetstate>({ type: "none" });
  const [toast, setToast] = useState<string | null>(null);

  const today = ymdWib(now);
  const say = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(null), 2800);
  };

  const searching = query.trim() !== "";
  const counts = useMemo(() => {
    const c: Record<TabKey, number> = { "hari-ini": 0, besok: 0, mendatang: 0, riwayat: 0 };
    for (const o of orders) c[tabOf(o, now)]++;
    return c;
  }, [orders, now]);

  const visible = useMemo(() => {
    let list = searching ? orders.filter((o) => matchesQuery(o, query)) : orders.filter((o) => tabOf(o, now) === tab);
    list = sortOrders(list);
    if (!searching && tab === "riwayat") list = [...list].reverse();
    return list;
  }, [orders, tab, query, searching, now]);

  const groups = useMemo(() => groupByDay(visible), [visible]);

  const reminders = useMemo(() => inAppReminders(orders, now), [orders, now]);
  const urgent = reminders.filter((r) => r.level === "urgent").length;
  const current: Order | undefined = sheet.type === "detail" || sheet.type === "form" ? orders.find((o) => o.id === sheet.id) : undefined;
  // Stabil supaya Sheet tidak memindahkan fokus tiap kali jam di layar diperbarui.
  const close = useCallback(() => setSheet({ type: "none" }), []);

  const save = async (d: OrderDraft) => {
    if (sheet.type === "form" && sheet.id) {
      await repo.update(sheet.id, d);
      say("Sudah diubah");
    } else {
      const o = await repo.create(d);
      say(`Sudah dicatat: ${o.nomor}`);
    }
    if (d.diinputOleh) staff.remember(d.diinputOleh);
    await refresh();
    close();
  };

  const setStatus = async (o: Order, s: Status) => {
    await repo.setStatus(o.id, s);
    say(s === "selesai" ? `${o.nomor} sudah beres` : s === "batal" ? `${o.nomor} dibatalkan` : `${o.nomor} jalan lagi`);
    await refresh();
    close();
  };

  const lunas = async (o: Order) => {
    const { id, nomor, status, dibuat, diubah, ...rest } = o;
    void id; void nomor; void status; void dibuat; void diubah;
    await repo.update(o.id, { ...rest, statusBayar: "lunas", metode: o.metode || "cash" });
    say(`${o.nomor} sudah lunas`);
    await refresh();
  };

  const emptyText: Record<TabKey, string> = {
    "hari-ini": "Belum ada PO hari ini",
    besok: "Besok masih kosong",
    mendatang: "Belum ada PO untuk lusa dan seterusnya",
    riwayat: "Belum ada PO yang selesai atau batal",
  };

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-28">
      <header className="sticky top-0 z-20 bg-paper px-4 pt-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[13px] italic text-ink2">Sate Beringin Pak Mail</p>
            <h1 className="font-judul text-[28px] font-bold leading-none">Buku Pesanan</h1>
          </div>
          <div className="flex items-center gap-1">
            {onLogout && (
              <button type="button" onClick={onLogout} data-testid="logout" className="min-h-11 rounded-[10px] px-2 text-sm font-semibold text-ink2 underline decoration-line-strong underline-offset-4 hover:bg-sunk">
                Keluar
              </button>
            )}
            <button type="button" onClick={() => setSheet({ type: "reminder" })} aria-label={`Pengingat, ${reminders.length} aktif`} data-testid="bell" className="relative grid size-11 place-items-center rounded-full hover:bg-sunk">
              <IconBell className="size-6" />
              {reminders.length > 0 && (
                <span className={cx("absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold text-white", urgent ? "bg-ember" : "bg-leaf")}>{reminders.length}</span>
              )}
            </button>
          </div>
        </div>
        <div className="relative mt-3">
          <IconSearch className="pointer-events-none absolute left-0.5 top-1/2 -translate-y-1/2 text-ink3" />
          <input aria-label="Cari PO" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama, HP, alamat, nomor PO" className="min-h-11 w-full border-b border-line-strong bg-transparent pl-8 text-[16px] placeholder:text-ink3/80 focus:border-ember" data-testid="search" />
        </div>
        {/* pembatas buku: tab menempel pada garis */}
        {!searching ? (
          <div role="tablist" aria-label="Kelompok PO" className="mt-2 flex items-end gap-0.5 border-b-2 border-ink">
            {TABS.map((t) => (
              <button key={t.key} role="tab" aria-selected={tab === t.key} type="button" onClick={() => setTab(t.key)} data-testid={`tab-${t.key}`} className={cx("font-judul min-h-11 whitespace-nowrap rounded-t-md px-2.5 text-[15px] font-semibold", tab === t.key ? "bg-ink text-paper" : "text-ink2 hover:bg-sunk", t.key === "riwayat" && "ml-auto")}>
                {t.label}
                {counts[t.key] > 0 && <span className={cx("tabular ml-1 font-sans text-[13px]", tab === t.key ? "text-paper/80" : "text-ink3")}>{counts[t.key]}</span>}
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-2 border-b-2 border-ink" />
        )}
      </header>

      <main className="px-4 pt-4">
        {!sharedMode && (
          <p className="mb-5 border-l-[3px] border-amber-ink/50 pl-3 text-[13px] text-ink2" data-testid="local-note">
            Mode lokal: catatan cuma ada di HP ini. Supaya semua HP lihat buku yang sama, sambungkan ke Supabase.{" "}
            <button type="button" className="font-semibold text-ink underline underline-offset-2" onClick={async () => { if (window.confirm("Hapus SEMUA PO di HP ini?")) { await repo.clearAll?.(); await refresh(); say("Buku PO sudah dikosongkan"); } }}>
              Kosongkan data
            </button>
          </p>
        )}
        {error && <Galat pesan={error} onRetry={refresh} />}
        {loading && <Memuat />}
        {!loading && searching && <p className="mb-3 text-sm text-ink2">Ketemu {visible.length} untuk &quot;{query.trim()}&quot;, dari semua tanggal</p>}
        {!loading && !error && groups.length === 0 && (
          <Kosong judul={searching ? "Tidak ketemu" : emptyText[tab]}>
            {searching ? "Coba nama panggilan, nomor HP, atau nomor PO." : tab !== "riwayat" ? "Tekan \"Catat PO\" di bawah kalau ada yang pesan." : "PO yang beres atau batal pindah ke sini."}
          </Kosong>
        )}
        {groups.map((g) => {
          const aktifDay = g.orders.filter((o) => o.status === "aktif");
          const rk = rekapHari(aktifDay);
          const terlewat = g.ymd < today && aktifDay.length > 0;
          return (
            <section key={g.ymd} className="mb-10" aria-label={fmtDay(g.ymd)}>
              <h2 className="font-judul mb-2 flex flex-wrap items-baseline gap-x-2 text-[22px] font-bold leading-tight">
                {dayLabel(g.ymd, today)}
                <span className="font-sans text-[14px] font-normal text-ink3">
                  {dayLabel(g.ymd, today) !== fmtDay(g.ymd) ? fmtDay(g.ymd) + ", " : ""}
                  {g.orders.length} PO
                </span>
                {terlewat && <span className="font-sans text-[13px] font-bold text-ember-ink underline decoration-wavy underline-offset-4">ada yang terlewat</span>}
              </h2>
              {aktifDay.length > 0 && (
                <div className="buku nota mb-5 py-[2px] pl-9 pr-3 text-[15px] leading-[30px]" data-testid="day-prod">
                  <p className="font-judul font-bold">Siapkan</p>
                  <ul>
                    <Baris label="Sate besar (SB)" n={rk.besar} satuan="tusuk" />
                    <Baris label="Sate kecil (SK)" n={rk.kecil} satuan="tusuk" />
                    <Baris label="Sate besar tanpa kulit (SBT)" n={rk.besarTanpaKulit ?? 0} satuan="tusuk" />
                    <Baris label="Sate kecil tanpa kulit (SKT)" n={rk.kecilTanpaKulit ?? 0} satuan="tusuk" />
                    <Baris label="Lontong" n={rk.lontong} satuan="biji" />
                    {rk.lain?.map((m) => <Baris key={`${m.nama}|${m.satuan}`} label={m.nama} n={m.qty} satuan={m.satuan} />)}
                  </ul>
                  {rk.lontong > 0 && (
                    <p className="text-[13px] leading-[30px] text-ink2">
                      godokan malam <b>{fmtNum(rk.lontongMalam)}</b> (PO 05.00-12.00)
                      <br />
                      godokan pagi <b>{fmtNum(rk.lontongPagi)}</b> (PO 12.01-21.00)
                    </p>
                  )}
                </div>
              )}
              <div className="nota sobek divide-y-[1.5px] divide-dashed divide-line-strong">
                {g.orders.map((o) => (
                  <OrderTicket key={o.id} order={o} now={now} onOpen={() => setSheet({ type: "detail", id: o.id })} />
                ))}
              </div>
            </section>
          );
        })}
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-2xl items-center justify-between gap-2 bg-gradient-to-t from-paper via-paper/90 to-transparent px-4 pb-4 pt-6">
        <button type="button" className={cx(btn.secondary, "pointer-events-auto min-h-12")} onClick={() => setSheet({ type: "paste" })} data-testid="paste-wa">
          <IconTempel /> Tempel chat WA
        </button>
        <button type="button" className={cx(btn.primary, "font-judul pointer-events-auto min-h-14 px-6 text-[18px]")} onClick={() => setSheet({ type: "form" })} data-testid="new-po">
          <IconPlus /> Catat PO
        </button>
      </div>

      {toast && (
        <div role="status" className="font-judul fixed inset-x-0 top-3 z-[60] mx-auto w-fit max-w-[90vw] -rotate-1 rounded-[3px] bg-ink px-4 py-2.5 text-[15px] font-semibold text-paper shadow-lg" data-testid="toast">
          {toast}
        </div>
      )}

      {sheet.type === "paste" && (
        <PasteSheet
          onClose={close}
          onFill={(imported) => setSheet({ type: "form", imported })}
          onSearch={(q) => {
            setQuery(q);
            close();
          }}
        />
      )}
      {sheet.type === "form" && (
        <OrderForm imported={sheet.imported} editing={current ?? null} orders={orders} staff={staff.staff} lastInputter={staff.last} onAddStaff={staff.add} onSave={save} onClose={close} />
      )}
      {sheet.type === "detail" && current && (
        <OrderDetail order={current} now={now} onClose={close} onEdit={() => setSheet({ type: "form", id: current.id })} onStatus={(s) => setStatus(current, s)} onLunas={() => lunas(current)} />
      )}
      {sheet.type === "reminder" && <ReminderPanel reminders={reminders} onClose={close} onOpenOrder={(id) => setSheet({ type: "detail", id })} />}
    </div>
  );
}

/** Satu baris daftar siapan; angka ditulis tangan. */
function Baris({ label, n, satuan }: { label: string; n: number; satuan: string }) {
  if (!n) return null;
  return (
    <li className="flex items-baseline gap-2">
      <span className="min-w-0 break-words">{label}</span>
      <span className="titik" aria-hidden />
      <span className="font-tulis text-[22px] leading-[30px]">{fmtNum(n)}</span>
      <span className={cx("text-[13px] text-ink3", satuan === "bungkus" ? "min-w-10" : "w-10")}>{satuan}</span>
    </li>
  );
}
