"use client";

import { useState } from "react";
import { parseOrder, type ParseResult } from "@/lib/parse";
import { ymdWib } from "@/lib/time";
import { IconWarn, Sheet, btn, cx, inputCls } from "./ui";

export interface Imported {
  teks: string;
  hasil: ParseResult;
}

const BUKAN_BARU = {
  ubah: "Sepertinya ini perubahan pesanan yang sudah ada. Cari PO-nya lalu ubah, supaya tidak dobel.",
  batal: "Sepertinya ini pembatalan. Cari PO-nya lalu batalkan.",
  lainnya: "Pesan ini sepertinya bukan pesanan.",
};

export function PasteSheet({ onClose, onFill, onSearch }: { onClose: () => void; onFill: (i: Imported) => void; onSearch: (q: string) => void }) {
  const [teks, setTeks] = useState("");
  const [tahan, setTahan] = useState<Imported | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  const baca = async () => {
    setSibuk(true);
    setGalat(null);
    try {
      const hasil = await parseOrder(teks, ymdWib(new Date()));
      if (hasil.jenisPesan === "baru") onFill({ teks, hasil });
      else setTahan({ teks, hasil });
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membaca pesan");
    } finally {
      setSibuk(false);
    }
  };

  const jenis = tahan?.hasil.jenisPesan;
  const kunci = tahan?.hasil.draft.nama || tahan?.hasil.draft.hp;

  return (
    <Sheet
      label="Tempel chat WA"
      title="Tempel chat WA"
      onClose={onClose}
      footer={
        <button type="button" className={cx(btn.primary, "w-full")} disabled={!teks.trim() || sibuk} onClick={baca} data-testid="paste-read">
          {sibuk ? "Lagi dibaca…" : "Baca pesan"}
        </button>
      }
    >
      <label htmlFor="f-chat" className="mb-1.5 block text-[14px] font-semibold text-ink2">
        Pesan dari pelanggan
      </label>
      <textarea
        id="f-chat"
        rows={8}
        className={cx(inputCls, "py-2")}
        value={teks}
        onChange={(e) => {
          setTeks(e.target.value);
          setTahan(null);
        }}
        placeholder="Tempel di sini, mis. pesan sate besar 50 tusuk besok jam 9, atas nama ..."
        autoComplete="off"
        data-testid="paste-text"
      />
      <p className="mt-2 text-[13px] text-ink3">Dibaca di HP ini saja, teks tidak dikirim ke mana pun. Tidak ada yang tersimpan sebelum kamu cek dan tekan Simpan.</p>
      {galat && (
        <p role="alert" className="mt-4 border-l-4 border-ember bg-ember-soft p-3 text-sm font-semibold text-ember-ink">
          {galat}
        </p>
      )}
      {tahan && jenis && jenis !== "baru" && (
        <div role="status" className="mt-4 border-l-4 border-amber-ink bg-amber-soft p-3 text-sm text-amber-ink" data-testid="paste-kind">
          <p className="flex items-start gap-2 font-semibold">
            <IconWarn className="shrink-0" /> {BUKAN_BARU[jenis]}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {jenis !== "lainnya" && (
              <button type="button" className={btn.secondary} onClick={() => onSearch(kunci ?? "")}>
                {kunci ? `Cari PO "${kunci}"` : "Lihat daftar PO"}
              </button>
            )}
            <button type="button" className={btn.ghost} onClick={() => onFill(tahan)}>
              Tetap isi PO baru
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
