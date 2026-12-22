"use client";

import { rupiah } from "@/lib/menu";
import { menitLagi, orderTotal, shortLine, sisaBayar } from "@/lib/orders";
import { fmtHm } from "@/lib/time";
import type { Order } from "@/lib/types";
import { IconBag, IconBike, IconCheck, cx } from "./ui";

/** Status bayar: LUNAS dan DP dicap seperti stempel tinta, "Belum bayar" ditandai pena merah. */
export function payBadge(o: Order) {
  if (o.statusBayar === "lunas") return <span className="stempel text-leaf-ink">Lunas</span>;
  if (o.statusBayar === "dp")
    return (
      <span className="inline-flex items-center gap-2.5">
        <span className="stempel text-amber-ink">DP</span>
        <span className="tabular text-[14px] font-semibold text-amber-ink">sisa {rupiah(sisaBayar(o))}</span>
      </span>
    );
  return <span className="text-[14px] font-bold text-ember-ink underline decoration-2 underline-offset-4">Belum bayar</span>;
}

function sisaWaktu(mins: number) {
  if (mins <= 0) return "Sekarang";
  return mins >= 55 ? "Tinggal 1 jam lagi" : `Tinggal ${mins} menit`;
}

/** Satu baris di lembar nota: jam ambil paling besar di kiri, garis putus-putus, isi di kanan. */
export function OrderTicket({ order: o, now, onOpen }: { order: Order; now: Date; onOpen: () => void }) {
  const mins = menitLagi(o, now);
  const aktif = o.status === "aktif";
  const soon = aktif && mins >= 0 && mins <= 60;
  const late = aktif && mins < -30;
  const coret = o.status === "batal" && "line-through";

  return (
    <button
      type="button"
      onClick={onOpen}
      data-testid="ticket"
      data-nomor={o.nomor}
      aria-label={`${o.nomor} ${o.nama} jam ${fmtHm(o.jam)}`}
      className={cx("flex w-full text-left hover:bg-sunk/60 active:bg-sunk", soon && "bg-ember-soft/50 shadow-[inset_5px_0_0_var(--color-ember)]", !aktif && "text-ink3")}
    >
      <div className={cx("w-[120px] shrink-0 py-3 pl-3.5", soon && "text-ember-ink")}>
        <span className={cx("font-judul tabular block text-[39px] font-bold leading-none tracking-tight", !aktif && "text-[30px]", coret)}>{fmtHm(o.jam)}</span>
        <span className="mt-1 block pr-2 text-[13px] font-semibold leading-tight">
          {o.status === "selesai" ? (
            <span className="inline-flex items-center gap-1 text-leaf-ink">
              <IconCheck className="size-4" /> Beres
            </span>
          ) : o.status === "batal" ? (
            "Batal"
          ) : soon ? (
            <span className="text-ember-ink">{sisaWaktu(mins)}</span>
          ) : late ? (
            <span className="text-amber-ink">Sudah lewat jam</span>
          ) : (
            <span className="font-normal text-ink3">{o.cara === "antar" ? "diantar" : o.lokasiAmbil === "rumah" ? "ambil di rumah" : "ambil di warung"}</span>
          )}
        </span>
      </div>

      <div className="min-w-0 flex-1 border-l-[1.5px] border-dashed border-line-strong py-3 pl-3 pr-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className={cx("truncate text-[18px] font-bold leading-tight", coret)}>{o.nama}</p>
          <span className="tabular shrink-0 text-[12px] text-ink3">{o.nomor}</span>
        </div>
        <p className="tabular mt-0.5 break-words text-[16px] font-semibold">{o.items.map(shortLine).join(" · ")}</p>
        {aktif && (
          <p className="mt-0.5 flex items-start gap-1.5 text-[14px] leading-snug text-ink2">
            {o.cara === "antar" ? <IconBike className="mt-0.5 size-4 shrink-0" /> : <IconBag className="mt-0.5 size-4 shrink-0" />}
            <span className="line-clamp-2">{o.cara === "antar" ? `${o.alamat} · diantar ${o.pelaksana}` : o.pelaksana ? `diambil ${o.pelaksana}` : "diambil sendiri"}</span>
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="tabular text-[14px]">{rupiah(orderTotal(o))}</span>
          {payBadge(o)}
        </div>
        <p className="mt-1 text-[12px] text-ink3">dicatat {o.diinputOleh}</p>
      </div>
    </button>
  );
}
