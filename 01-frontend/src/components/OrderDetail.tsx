"use client";

import { useState } from "react";
import { rupiah, wadahLabel } from "@/lib/menu";
import { describeLine, dibayar, menitLagi, orderSubtotal, orderTotal, sesiLontong, sisaBayar, sumProduction, prodText } from "@/lib/orders";
import { fmtDay, fmtHm } from "@/lib/time";
import type { Order, Status } from "@/lib/types";
import { payBadge } from "./OrderTicket";
import { IconCheck, IconPhone, Sheet, btn, cx } from "./ui";

const METODE: Record<string, string> = { cash: "Cash", qris: "QRIS", transfer: "Transfer", "": "-" };

export function OrderDetail({
  order: o,
  now,
  onClose,
  onEdit,
  onStatus,
  onLunas,
}: {
  order: Order;
  now: Date;
  onClose: () => void;
  onEdit: () => void;
  onStatus: (s: Status) => Promise<void>;
  onLunas: () => Promise<void>;
}) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };
  const hp = o.hp.replace(/\D/g, "");
  const wa = hp ? `https://wa.me/${hp.startsWith("0") ? "62" + hp.slice(1) : hp}` : "";
  const mins = menitLagi(o, now);
  const doneLabel = o.cara === "antar" ? "Sudah diantar" : "Sudah diambil";

  return (
    <Sheet
      label={`Detail ${o.nomor}`}
      title={
        <span className="flex items-center gap-2">
          {o.nomor}
          {o.status === "selesai" && <span className="stempel text-leaf-ink">Beres</span>}
          {o.status === "batal" && <span className="stempel text-ember-ink">Batal</span>}
        </span>
      }
      onClose={onClose}
      footer={
        o.status === "aktif" ? (
          confirmCancel ? (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">Batalkan PO {o.nama}? PO tetap tersimpan di Riwayat.</p>
              <div className="flex gap-2">
                <button className={cx(btn.secondary, "flex-1")} onClick={() => setConfirmCancel(false)} type="button">
                  Tidak jadi
                </button>
                <button className={cx(btn.danger, "flex-1")} disabled={busy} onClick={() => run(() => onStatus("batal"))} type="button" data-testid="confirm-cancel">
                  Ya, batalkan
                </button>
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button className={btn.secondary} type="button" onClick={onEdit} data-testid="edit">
                Ubah
              </button>
              <button className={btn.danger} type="button" onClick={() => setConfirmCancel(true)} data-testid="cancel">
                Batalkan
              </button>
              <button className={cx(btn.primary, "flex-1")} type="button" disabled={busy} onClick={() => run(() => onStatus("selesai"))} data-testid="done">
                {doneLabel}
              </button>
            </div>
          )
        ) : (
          <button className={cx(btn.secondary, "w-full")} type="button" disabled={busy} onClick={() => run(() => onStatus("aktif"))} data-testid="reactivate">
            Aktifkan lagi
          </button>
        )
      }
    >
      {/* kepala nota: kapan, lalu bagaimana */}
      <div className="border-b-2 border-ink pb-3">
        <p className="text-[15px] text-ink2">
          {o.cara === "antar" ? "Diantar" : o.lokasiAmbil === "rumah" ? "Diambil di rumah" : "Diambil di warung"} hari {fmtDay(o.tanggal)}, jam
        </p>
        <div className="flex items-end justify-between gap-3">
          <p className="font-judul tabular text-[56px] font-bold leading-[1.05] tracking-tight">{fmtHm(o.jam)}</p>
          {o.status === "aktif" && mins >= 0 && mins <= 60 && (
            <p className="pb-2 text-[15px] font-bold text-ember-ink">{mins <= 0 ? "Sekarang" : mins >= 55 ? "Tinggal 1 jam lagi" : `Tinggal ${mins} menit`}</p>
          )}
        </div>
        <p className="font-judul text-[22px] font-bold leading-tight">{o.nama}</p>
      </div>

      <Block title="Pesanan">
        <ul className="text-[16px]">
          {o.items.map((l) => (
            <li key={l.id} className="border-b border-dotted border-line-strong py-1.5">
              {describeLine(l)}
            </li>
          ))}
        </ul>
        <p className="tabular mt-2 text-[15px]">
          Siapkan <b>{prodText(sumProduction(o.items))}</b>
          {sumProduction(o.items).lontong > 0 && <span className="text-ink3">, lontong dari godokan {sesiLontong(o.jam) === "malam" ? "malam sebelumnya" : "pagi"}</span>}
        </p>
        <p className="text-[15px] text-ink2">Bungkus: {wadahLabel(o.wadah)}</p>
        {o.catatan && <p className="mt-2 border-l-[3px] border-amber-ink/70 bg-amber-soft px-3 py-2 text-[15px] text-amber-ink">Catatan: {o.catatan}</p>}
      </Block>

      <Block title={o.cara === "antar" ? "Antar ke" : "Yang ambil"}>
        {o.cara === "antar" ? (
          <>
            <p className="text-[16px] font-semibold">{o.alamat}</p>
            <p className="text-[15px] text-ink2">Diantar oleh {o.pelaksana}</p>
          </>
        ) : (
          <p className="text-[16px]">{o.pelaksana ? `Diambil ${o.pelaksana}` : "Diambil pemesan sendiri"}</p>
        )}
        {o.hp ? (
          <div className="mt-2 flex flex-wrap gap-2">
            <a href={`tel:${hp}`} className={btn.secondary}>
              <IconPhone className="size-4" /> {o.hp}
            </a>
            <a href={wa} target="_blank" rel="noreferrer" className={btn.secondary}>
              Chat WA
            </a>
          </div>
        ) : (
          <p className="mt-1 text-[14px] text-ink3">Tidak ada nomor HP</p>
        )}
      </Block>

      <Block title="Bayar">
        <dl className="nota sobek tabular px-3 py-2 text-[15px]">
          <Row k="Pesanan" v={rupiah(orderSubtotal(o))} />
          <Row k="Packing" v={rupiah(o.biayaPacking)} />
          <Row k="Total" v={rupiah(orderTotal(o))} strong />
          <Row k="Sudah dibayar" v={rupiah(dibayar(o))} />
          <Row k="Sisa" v={rupiah(sisaBayar(o))} strong />
        </dl>
        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
          {o.statusBayar !== "belum" && (
            <span className="mr-auto flex items-center gap-1.5 text-[14px] text-ink2">
              <IconCheck className="size-4" /> bayar lewat {METODE[o.metode]}
            </span>
          )}
          {payBadge(o)}
        </div>
        {o.status === "aktif" && o.statusBayar !== "lunas" && (
          <button type="button" className={cx(btn.secondary, "mt-3 w-full")} disabled={busy} onClick={() => run(onLunas)} data-testid="lunasi">
            Tandai sudah lunas
          </button>
        )}
      </Block>

      <p className="mt-6 text-[14px] text-ink3">
        Dicatat <b className="text-ink">{o.diinputOleh}</b>. Kalau ada yang kurang jelas, tanya ke dia.
      </p>
    </Sheet>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className="font-judul mb-1.5 text-[17px] font-bold text-ink2">{title}</h3>
      {children}
    </section>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={cx("flex justify-between py-0.5", strong && "font-bold")}>
      <dt className={strong ? "" : "text-ink2"}>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
