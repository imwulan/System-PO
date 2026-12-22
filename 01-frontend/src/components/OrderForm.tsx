"use client";

import { useMemo, useState } from "react";
import { HARGA, WADAH_LIST, SL_PRESETS, NAMA_KIND, rupiah } from "@/lib/menu";
import { dibayar, emptyDraft, findDuplicates, orderSubtotal, orderTotal, sisaBayar, uid } from "@/lib/orders";
import { fmtDay, normHm, ymdWib } from "@/lib/time";
import type { Kind, Line, Order, OrderDraft } from "@/lib/types";
import { hasErrors, validateDraft } from "@/lib/validate";
import { LineEditor } from "./LineEditor";
import type { Imported } from "./PasteSheet";
import { CekNote, Field, IconPlus, IconWarn, NumInput, Section, Segmented, Sheet, btn, cx, inputCls } from "./ui";

function newLine(kind: Kind): Line {
  if (kind === "SL") {
    const p = SL_PRESETS[0];
    return { id: uid(), kind, qty: 1, ukuran: p.ukuran, hargaPorsi: p.harga, satePerPorsi: p.sate, lontongPerPorsi: p.lontong };
  }
  if (kind === "LAIN") return { id: uid(), kind, qty: 0, nama: "", harga: 0, satuan: "porsi" };
  return { id: uid(), kind, qty: 0 };
}

const draftOf = (o: Order): OrderDraft => ({
  nama: o.nama,
  hp: o.hp,
  items: o.items,
  tanggal: o.tanggal,
  jam: o.jam,
  cara: o.cara,
  lokasiAmbil: o.lokasiAmbil,
  pelaksana: o.pelaksana,
  alamat: o.alamat,
  wadah: o.wadah,
  biayaPacking: o.biayaPacking,
  statusBayar: o.statusBayar,
  dp: o.dp,
  metode: o.metode,
  diinputOleh: o.diinputOleh,
  catatan: o.catatan,
});

export function OrderForm({
  editing,
  imported,
  orders,
  staff,
  lastInputter,
  onAddStaff,
  onSave,
  onClose,
}: {
  editing: Order | null;
  /** Draf hasil "Tempel chat WA". Tetap harus dicek dan disimpan manual. */
  imported?: Imported;
  orders: Order[];
  staff: string[];
  lastInputter: string;
  onAddStaff: (n: string) => void;
  onSave: (d: OrderDraft) => Promise<void>;
  onClose: () => void;
}) {
  const [d, setD] = useState<OrderDraft>(() => {
    if (editing) return draftOf(editing);
    const kosong = emptyDraft(ymdWib(new Date()), lastInputter);
    // Dari chat: tanggal yang tidak terbaca dibiarkan kosong, jangan diam-diam dianggap hari ini.
    return imported ? { ...kosong, tanggal: "", ...imported.hasil.draft } : kosong;
  });
  const hasil = imported?.hasil;
  const cek = (k: keyof OrderDraft) => (hasil?.perluDicek.includes(k) ? (hasil.alasan?.[k] ?? "Cek isian ini") : undefined);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [newStaff, setNewStaff] = useState("");

  const set = <K extends keyof OrderDraft>(k: K, v: OrderDraft[K]) => setD((cur) => ({ ...cur, [k]: v }));
  const errors = useMemo(() => validateDraft(d), [d]);
  const show = tried; // tampilkan galat setelah percobaan simpan pertama
  const dups = useMemo(() => findDuplicates(d, orders, editing?.id), [d, orders, editing]);
  const total = orderTotal(d);

  const addLine = (k: Kind) => set("items", [...d.items, newLine(k)]);
  const setLine = (l: Line) => set("items", d.items.map((x) => (x.id === l.id ? l : x)));

  const submit = async () => {
    setTried(true);
    if (hasErrors(errors)) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[role="alert"]')?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    setSaving(true);
    setSaveErr(null);
    try {
      const items = d.items.map((l) => (l.kind === "LAIN" ? { ...l, nama: l.nama?.trim() } : l));
      await onSave({ ...d, items, nama: d.nama.trim(), jam: normHm(d.jam), pelaksana: d.pelaksana.trim(), alamat: d.alamat.trim() });
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : "Gagal menyimpan");
      setSaving(false);
    }
  };

  const sameDay = dups.filter((x) => x.level === "hari-sama");
  const otherDay = dups.filter((x) => x.level === "tanggal-lain");

  return (
    <Sheet
      label={editing ? "Ubah PO" : "Catat PO baru"}
      title={editing ? `Ubah ${editing.nomor}` : "Catat PO baru"}
      onClose={onClose}
      footer={
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-ink3">Total</p>
            <p className="font-judul tabular w-fit border-b-4 border-double border-ink text-[24px] font-bold leading-tight" data-testid="form-total">
              {rupiah(total)}
            </p>
          </div>
          <button type="button" className={cx(btn.primary, "min-w-36")} disabled={saving} onClick={submit} data-testid="save">
            {saving ? "Lagi dicatat…" : sameDay.length ? "Tetap simpan" : "Simpan PO"}
          </button>
        </div>
      }
    >
      {imported && (
        <div className="nota sobek mb-8 p-3 text-[14px]" data-testid="chat-source">
          <p className="font-judul text-[16px] font-bold">Diisi dari chat. Cek dulu sebelum disimpan.</p>
          <p className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap break-words border-l-[3px] border-line-strong pl-2 text-ink2">{imported.teks}</p>
          {imported.hasil.tidakTerbaca.length > 0 && (
            <div className="mt-2 bg-amber-soft p-2 text-amber-ink">
              <p className="font-semibold">Perlu dicek: baris ini tidak terbaca</p>
              <ul className="list-disc pl-5">
                {imported.hasil.tidakTerbaca.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <Section title="Siapa yang pesan">
        <Field label="Nama pemesan" htmlFor="f-nama" warn={cek("nama")} error={show ? errors.nama : undefined}>
          <input id="f-nama" className={inputCls} value={d.nama} onChange={(e) => set("nama", e.target.value)} aria-invalid={(show && !!errors.nama) || undefined} autoComplete="off" />
        </Field>
        <Field label="No. HP" htmlFor="f-hp" warn={cek("hp")} optional>
          <input id="f-hp" className={inputCls} inputMode="tel" value={d.hp} onChange={(e) => set("hp", e.target.value)} placeholder="08xxxxxxxxxx" autoComplete="off" />
        </Field>
        {dups.length > 0 && (
          <div className="border-l-4 border-amber-ink bg-amber-soft p-3 text-sm text-amber-ink" role="status" data-testid="dup-warning">
            <p className="flex items-center gap-2 font-semibold">
              <IconWarn /> Kemungkinan pesanan dobel
            </p>
            <ul className="mt-1 list-disc pl-5">
              {sameDay.map((x) => (
                <li key={x.order.id}>
                  {x.order.nomor} atas nama {x.order.nama} sudah ada di tanggal yang sama ({x.alasan}).
                </li>
              ))}
              {otherDay.map((x) => (
                <li key={x.order.id}>
                  {x.order.nama} juga punya {x.order.nomor} pada {fmtDay(x.order.tanggal)} ({x.alasan}).
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs">Cek dulu. Kalau memang pesanan berbeda, tetap boleh disimpan.</p>
          </div>
        )}
      </Section>

      <Section title="Pesan apa">
        <CekNote pesan={cek("items")} />
        {/* daftar menu seperti papan harga di warung */}
        <div className="nota grid grid-cols-2 overflow-hidden" role="group" aria-label="Tambah item pesanan">
          {(["SB", "SK", "L", "SL", "SBT", "SKT"] as const).map((k, i) => (
            <button key={k} type="button" onClick={() => addLine(k)} className={cx("flex min-h-14 items-center gap-2 border-line-strong px-3 text-left hover:bg-sunk active:bg-sunk", i % 2 === 0 && "border-r border-dashed", "border-b border-dashed")} aria-label={`Tambah ${NAMA_KIND[k]}`} data-testid={`add-${k}`}>
              <IconPlus className="size-4 shrink-0 text-ember" />
              <span className="min-w-0">
                <span className="block text-[15px] font-bold leading-tight">
                  {NAMA_KIND[k]} <span className="font-normal text-ink3">{k}</span>
                </span>
                <span className="tabular block text-[12px] text-ink3">{k === "SL" ? "paket per porsi" : rupiah(HARGA[k])}</span>
              </span>
            </button>
          ))}
          <button type="button" onClick={() => addLine("LAIN")} className="col-span-2 flex min-h-14 items-center gap-2 px-3 text-left hover:bg-sunk active:bg-sunk" data-testid="add-LAIN">
            <IconPlus className="size-4 shrink-0 text-ember" />
            <span className="min-w-0">
              <span className="block text-[15px] font-bold leading-tight">Menu lain</span>
              <span className="block text-[12px] text-ink3">tulis sendiri nama dan harganya</span>
            </span>
          </button>
        </div>
        {d.items.length === 0 && (
          <p className={cx("px-1 text-[14px]", show && errors.items ? "font-semibold text-ember-ink" : "text-ink3")} role={show && errors.items ? "alert" : undefined}>
            {show && errors.items ? errors.items : "Pesan apa? Pencet menunya di atas."}
          </p>
        )}
        {d.items.map((l) => (
          <LineEditor key={l.id} line={l} error={show ? errors.lines[l.id] : undefined} onChange={setLine} onRemove={() => set("items", d.items.filter((x) => x.id !== l.id))} />
        ))}
      </Section>

      <Section title="Ambil atau antar">
        <CekNote pesan={cek("cara")} />
        <Segmented
          label="Cara terima"
          value={d.cara}
          options={[
            { value: "ambil", label: "Diambil" },
            { value: "antar", label: "Diantar" },
          ]}
          onChange={(v) => set("cara", v)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tanggal" htmlFor="f-tgl" warn={cek("tanggal")} error={show ? errors.tanggal : undefined}>
            <input id="f-tgl" type="date" className={cx(inputCls, "tabular")} value={d.tanggal} onChange={(e) => set("tanggal", e.target.value)} aria-invalid={(show && !!errors.tanggal) || undefined} />
          </Field>
          <Field label="Jam" htmlFor="f-jam" warn={cek("jam")} error={show ? errors.jam : undefined} hint="Hanya 05.00 sampai 21.00">
            <input id="f-jam" type="time" min="05:00" max="21:00" className={cx(inputCls, "tabular")} value={d.jam} onChange={(e) => set("jam", e.target.value)} aria-invalid={(show && !!errors.jam) || undefined} />
          </Field>
        </div>
        {d.cara === "ambil" ? (
          <>
            <Segmented
              label="Lokasi ambil"
              value={d.lokasiAmbil}
              options={[
                { value: "warung", label: "Warung" },
                { value: "rumah", label: "Rumah" },
              ]}
              onChange={(v) => set("lokasiAmbil", v)}
            />
            <Field label="Yang mengambil" htmlFor="f-pel" hint="Kosongkan kalau pemesan sendiri yang ambil." optional>
              <input id="f-pel" className={inputCls} value={d.pelaksana} onChange={(e) => set("pelaksana", e.target.value)} placeholder="mis. sopir kantor, suami" />
            </Field>
          </>
        ) : (
          <>
            <Field label="Alamat pengantaran" htmlFor="f-alm" warn={cek("alamat")} error={show ? errors.alamat : undefined}>
              <textarea id="f-alm" rows={2} className={cx(inputCls, "py-2")} value={d.alamat} onChange={(e) => set("alamat", e.target.value)} aria-invalid={(show && !!errors.alamat) || undefined} />
            </Field>
            <Field label="Yang mengantar" htmlFor="f-pel2" error={show ? errors.pelaksana : undefined}>
              <input id="f-pel2" list="staff-list" className={inputCls} value={d.pelaksana} onChange={(e) => set("pelaksana", e.target.value)} aria-invalid={(show && !!errors.pelaksana) || undefined} />
            </Field>
          </>
        )}
        <datalist id="staff-list">
          {staff.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </Section>

      <Section title="Bungkusnya">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Wadah" htmlFor="f-wadah" warn={cek("wadah")}>
            <select
              id="f-wadah"
              className={inputCls}
              value={d.wadah}
              onChange={(e) => {
                const w = WADAH_LIST.find((x) => x.key === e.target.value);
                setD((cur) => ({ ...cur, wadah: w?.key ?? "kertas", biayaPacking: w?.biayaDefault ?? 0 }));
              }}
            >
              {WADAH_LIST.map((w) => (
                <option key={w.key} value={w.key}>
                  {w.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Biaya packing (Rp)" htmlFor="f-pack" error={show ? errors.packing : undefined}>
            <NumInput id="f-pack" value={d.biayaPacking} onChange={(n) => set("biayaPacking", n)} placeholder="0" step={500} />
          </Field>
        </div>
      </Section>

      <Section title="Bayar">
        <CekNote pesan={cek("statusBayar")} />
        <CekNote pesan={cek("metode")} />
        <Segmented
          label="Status bayar"
          value={d.statusBayar}
          options={[
            { value: "belum", label: "Belum bayar" },
            { value: "dp", label: "DP" },
            { value: "lunas", label: "Lunas" },
          ]}
          onChange={(v) => set("statusBayar", v)}
        />
        {d.statusBayar === "dp" && (
          <Field label="Nominal DP (Rp)" htmlFor="f-dp" warn={cek("dp")} error={show ? errors.dp : undefined}>
            <NumInput id="f-dp" value={d.dp} onChange={(n) => set("dp", n)} invalid={show && !!errors.dp} placeholder="mis. 200000" step={1000} />
          </Field>
        )}
        {d.statusBayar !== "belum" && (
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-ink2">Cara bayar</p>
            <Segmented
              label="Cara bayar"
              value={(d.metode || "") as "cash" | "qris" | "transfer"}
              options={[
                { value: "cash", label: "Cash" },
                { value: "qris", label: "QRIS" },
                { value: "transfer", label: "Transfer" },
              ]}
              onChange={(v) => set("metode", v)}
            />
            {show && errors.metode && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-ember-ink">
                {errors.metode}
              </p>
            )}
          </div>
        )}
        <dl className="nota tabular px-3 py-2 text-[15px]">
          <Row k="Pesanan" v={rupiah(orderSubtotal(d))} />
          <Row k="Packing" v={rupiah(d.biayaPacking || 0)} />
          <Row k="Total" v={rupiah(total)} strong />
          <Row k="Sudah dibayar" v={rupiah(dibayar(d))} />
          <Row k="Sisa" v={rupiah(sisaBayar(d))} strong />
        </dl>
      </Section>

      <Section title="Yang mencatat">
        <Field label="Dicatat oleh" htmlFor="f-by" error={show ? errors.diinputOleh : undefined} hint="Supaya kalau ada yang urgent, langsung tahu tanya ke siapa.">
          <select id="f-by" className={inputCls} value={d.diinputOleh} onChange={(e) => set("diinputOleh", e.target.value)} aria-invalid={(show && !!errors.diinputOleh) || undefined}>
            <option value="">Pilih nama…</option>
            {staff.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            {d.diinputOleh && !staff.includes(d.diinputOleh) && <option value={d.diinputOleh}>{d.diinputOleh}</option>}
          </select>
        </Field>
        <div className="flex gap-2">
          <input aria-label="Nama baru" className={inputCls} value={newStaff} onChange={(e) => setNewStaff(e.target.value)} placeholder="Tambah nama (mis. Bu Tini)" />
          <button
            type="button"
            className={btn.secondary}
            onClick={() => {
              const n = newStaff.trim();
              if (!n) return;
              onAddStaff(n);
              set("diinputOleh", n);
              setNewStaff("");
            }}
          >
            Tambah
          </button>
        </div>
        <Field label="Catatan" htmlFor="f-cat" warn={cek("catatan")} optional>
          <textarea id="f-cat" rows={2} className={cx(inputCls, "py-2")} value={d.catatan} onChange={(e) => set("catatan", e.target.value)} placeholder="mis. bumbu dipisah, tidak pedas" />
        </Field>
      </Section>

      {saveErr && (
        <p role="alert" className="mt-5 border-l-4 border-ember bg-ember-soft p-3 text-sm font-semibold text-ember-ink">
          Belum tersimpan: {saveErr}
        </p>
      )}
      {show && hasErrors(errors) && (
        <p role="alert" className="mt-5 border-l-4 border-ember bg-ember-soft p-3 text-sm font-semibold text-ember-ink">
          Masih ada yang kurang. Lihat yang merah.
        </p>
      )}
    </Sheet>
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
