import { IconSate, IconWarn, btn } from "./ui";

/** Memuat: garis-garis nota yang sedang "diisi". */
export function Memuat() {
  return (
    <div role="status" className="mx-auto w-full max-w-2xl px-4 py-8">
      <p className="font-judul mb-3 flex items-center gap-2 text-[17px] font-semibold text-ink2">
        <IconSate className="size-6" /> Lagi buka buku pesanan…
      </p>
      <div className="nota flex flex-col gap-4 p-4" aria-hidden>
        {["w-2/3", "w-5/6", "w-1/2"].map((w) => (
          <div key={w} className="flex items-center gap-4">
            <span className="muat h-7 w-16" />
            <span className={`muat h-3 ${w}`} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function Kosong({ judul, children }: { judul: string; children: React.ReactNode }) {
  return (
    <div className="buku nota sobek py-[30px] pl-10 pr-4 leading-[30px]" data-testid="empty">
      <IconSate className="mb-[30px] size-[60px] text-ink3" />
      <p className="font-judul text-[20px] font-bold">{judul}</p>
      <p className="text-[15px] text-ink2">{children}</p>
    </div>
  );
}

export function Galat({ pesan, onRetry }: { pesan: string; onRetry: () => void }) {
  return (
    <div role="alert" className="mb-5 border-l-4 border-ember bg-ember-soft p-4">
      <p className="font-judul flex items-center gap-2 text-[18px] font-bold text-ember-ink">
        <IconWarn /> Buku pesanan belum bisa dibuka
      </p>
      <p className="mt-1 text-sm text-ember-ink">{pesan}. Cek sinyal HP, lalu coba lagi.</p>
      <button type="button" className={`${btn.secondary} mt-3`} onClick={onRetry}>
        Coba lagi
      </button>
    </div>
  );
}
