"use client";

import { useEffect, useState } from "react";
import { enablePush, pushState, type PushState } from "@/lib/push";
import type { InAppReminder } from "@/lib/reminders";
import { IconBell, IconWarn, Sheet, btn, cx } from "./ui";

const PUSH_TEXT: Record<PushState, string> = {
  "tidak-didukung": "Browser ini belum mendukung notifikasi HP. Coba Chrome di Android atau pasang ke layar utama di iPhone.",
  "perlu-install": "Di iPhone, pasang dulu ke layar utama: tombol Bagikan lalu Tambah ke Layar Utama. Buka dari ikon itu, baru aktifkan notifikasi.",
  ditolak: "Izin notifikasi ditolak. Aktifkan lagi lewat pengaturan situs di browser.",
  belum: "Notifikasi HP belum aktif di perangkat ini.",
  aktif: "Notifikasi HP aktif di perangkat ini.",
  "server-belum": "Notifikasi HP butuh server (Supabase + kunci VAPID). Belum disiapkan, jadi pengingat hanya tampil di sini saat aplikasi dibuka.",
};

export function ReminderPanel({
  reminders,
  onOpenOrder,
  onClose,
}: {
  reminders: InAppReminder[];
  onOpenOrder: (id: string) => void;
  onClose: () => void;
}) {
  const [ps, setPs] = useState<PushState | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    pushState().then((s) => live && setPs(s));
    return () => {
      live = false;
    };
  }, []);

  return (
    <Sheet label="Pengingat" title="Pengingat" onClose={onClose}>
      <ul className="nota divide-y-[1.5px] divide-dashed divide-line-strong" data-testid="reminder-list">
        {reminders.length === 0 && (
          <li className="buku py-[30px] pl-10 pr-4 text-[15px] leading-[30px] text-ink2">
            <span className="font-judul block text-[19px] font-bold text-ink">Belum ada yang perlu diingatkan</span>
            Ringkasan besok muncul setelah jam 09.00, ringkasan hari ini setelah jam 05.00, dan PO yang tinggal 1 jam lagi.
          </li>
        )}
        {reminders.map((r) => (
          <li key={r.id} className={cx("flex gap-3 p-3", r.level === "urgent" && "bg-ember-soft/60 shadow-[inset_5px_0_0_var(--color-ember)]")}>
            {r.level === "urgent" ? <IconWarn className="mt-0.5 shrink-0 text-ember" /> : <IconBell className="mt-0.5 shrink-0 text-ink3" />}
            <div className="min-w-0">
              <p className="font-judul text-[17px] font-bold leading-snug">{r.title}</p>
              <p className="mt-0.5 text-[14px] text-ink2">{r.body}</p>
              {r.orderId && (
                <button type="button" className={cx(btn.ghost, "-ml-3 underline underline-offset-4")} onClick={() => onOpenOrder(r.orderId as string)}>
                  Buka PO
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <section className="mt-10">
        <h3 className="font-judul mb-1 text-[17px] font-bold text-ink2">Notifikasi ke HP</h3>
        <p className="text-sm text-ink2" data-testid="push-status">
          {ps ? PUSH_TEXT[ps] : "Lagi dicek…"}
        </p>
        <p className="mt-1 text-xs text-ink3">Jadwal: H-1 jam 09.00, hari-H jam 05.00, dan 1 jam sebelum ambil/antar.</p>
        {ps === "belum" && (
          <button
            type="button"
            className={cx(btn.primary, "mt-3 w-full")}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setErr(null);
              try {
                setPs(await enablePush());
              } catch (e) {
                setErr(e instanceof Error ? e.message : "Gagal mengaktifkan");
              } finally {
                setBusy(false);
              }
            }}
          >
            Aktifkan notifikasi di HP ini
          </button>
        )}
        {err && (
          <p role="alert" className="mt-2 text-xs font-medium text-ember-ink">
            {err}
          </p>
        )}
      </section>
    </Sheet>
  );
}
