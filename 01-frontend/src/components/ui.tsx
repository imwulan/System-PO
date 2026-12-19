"use client";

import { useEffect, useRef } from "react";

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

/* ---------- Ikon buatan sendiri (kisi 24, garis 1.75) ---------- */
type IconProps = { className?: string };
const base = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};
export const IconPlus = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconBell = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M6 9a6 6 0 1 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </svg>
);
export const IconSearch = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </svg>
);
export const IconClose = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const IconPhone = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z" />
  </svg>
);
export const IconWarn = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M12 4 2.5 20h19L12 4Z" />
    <path d="M12 10v4M12 17.2v.1" />
  </svg>
);
export const IconCheck = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
export const IconBike = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <circle cx="6" cy="16" r="3.5" />
    <circle cx="18" cy="16" r="3.5" />
    <path d="M6 16l4-8h4l4 8M10 8H8" />
  </svg>
);
export const IconBag = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M5 8h14l-1 12H6L5 8Z" />
    <path d="M9 8a3 3 0 0 1 6 0" />
  </svg>
);

/** Tiga tusuk sate: dipakai untuk keadaan kosong dan memuat. */
export const IconSate = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M3 21 8 16M9 21l5-5M15 21l5-5" />
    <path d="m8 16 7-12M14 16l5-10M20 16l1-3" />
    <path d="m9.5 11.5 3.5 2M11.5 8l3.5 2M15.5 11l3 1.5M17 8l2.5 1.3" />
  </svg>
);
export const IconTempel = ({ className }: IconProps) => (
  <svg {...base} className={className}>
    <path d="M9 4H6v17h12V4h-3" />
    <path d="M9 3h6v3H9zM9 11h6M9 15h4" />
  </svg>
);

/* ---------- Tombol ---------- */
export const btn = {
  primary:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-ember px-4 text-[15px] font-semibold text-white shadow-[0_2px_0_#7a3009] hover:bg-ember-dark active:translate-y-px disabled:opacity-50 disabled:pointer-events-none",
  secondary:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line-strong bg-card px-4 text-[15px] font-medium text-ink hover:bg-sunk active:translate-y-px disabled:opacity-50 disabled:pointer-events-none",
  ghost:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-3 text-[15px] font-medium text-ink2 hover:bg-sunk active:translate-y-px disabled:opacity-50 disabled:pointer-events-none",
  danger:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-ember/40 bg-card px-4 text-[15px] font-medium text-ember-ink hover:bg-ember-soft active:translate-y-px disabled:opacity-50 disabled:pointer-events-none",
};

/* Isian seperti menulis di garis nota: garis bawah tebal, sudut hampir tajam. */
export const inputCls =
  "min-h-11 w-full rounded-t-[4px] border border-b-2 border-line border-b-ink3 bg-card px-3 text-[16px] text-ink placeholder:text-ink3/70 focus:border-b-ember aria-[invalid=true]:border-ember aria-[invalid=true]:bg-ember-soft/50 disabled:opacity-60";

/* ---------- Penanda "perlu dicek" (isian dari chat) ---------- */
export function CekNote({ pesan }: { pesan?: string }) {
  if (!pesan) return null;
  return (
    <p className="border-l-[3px] border-amber-ink/70 bg-amber-soft px-2 py-1 text-[13px] leading-snug text-amber-ink" data-testid="cek">
      <b>Perlu dicek:</b> {pesan}
    </p>
  );
}

/* ---------- Field ---------- */
export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  optional,
  warn,
}: {
  label: string;
  warn?: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[14px] font-semibold text-ink2">
        {label}
        {optional && <span className="ml-1 font-normal text-ink3">(opsional)</span>}
      </label>
      {children}
      <CekNote pesan={warn} />
      {hint && !error && <p className="text-xs text-ink3">{hint}</p>}
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-[13px] font-semibold text-ember-ink">
          <IconWarn className="size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------- Segmented (radio) ---------- */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex divide-x divide-line-strong overflow-hidden rounded-[8px] border border-line-strong bg-card">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cx(
              "min-h-11 flex-1 px-2 text-[15px] font-semibold",
              on ? "bg-ink text-paper" : "text-ink2 hover:bg-sunk hover:text-ink",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Badge ---------- */
const tone = {
  neutral: "bg-sunk text-ink2",
  leaf: "bg-leaf-soft text-leaf-ink",
  ember: "bg-ember-soft text-ember-ink",
  amber: "bg-amber-soft text-amber-ink",
};
export function Badge({ tone: t = "neutral", children }: { tone?: keyof typeof tone; children: React.ReactNode }) {
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", tone[t])}>
      {children}
    </span>
  );
}

/* ---------- Sheet (dialog) ---------- */
export function Sheet({
  title,
  onClose,
  children,
  footer,
  label,
}: {
  title: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 md:items-center" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="sheet-in flex max-h-[94dvh] w-full flex-col rounded-t-[18px] bg-paper shadow-[0_-8px_30px_rgba(43,36,32,0.25)] outline-none md:max-w-xl md:rounded-[10px]"
      >
        <div className="flex items-center justify-between gap-3 border-b-2 border-ink py-2 pl-4 pr-2">
          <h2 className="font-judul text-[22px] font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid size-11 place-items-center rounded-xl text-ink2 hover:bg-sunk">
            <IconClose />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-6 pt-4">{children}</div>
        {footer && <div className="border-t-[1.5px] border-dashed border-line-strong bg-card px-4 py-3">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Seksi formulir ---------- */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-9 first:mt-0">
      <h3 className="font-judul mb-3 flex items-center gap-3 text-[19px] font-bold">
        {title}
        <span className="h-px flex-1 bg-line-strong" aria-hidden />
      </h3>
      <div className="flex flex-col gap-3.5">{children}</div>
    </section>
  );
}

/** Input angka: kosong saat 0, menolak huruf. */
export function NumInput({
  value,
  onChange,
  id,
  invalid,
  placeholder,
  ariaLabel,
  step,
  decimal,
}: {
  value: number;
  onChange: (n: number) => void;
  id?: string;
  invalid?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  step?: number;
  decimal?: boolean;
}) {
  return (
    <input
      id={id}
      aria-label={ariaLabel}
      type="number"
      inputMode={decimal ? "decimal" : "numeric"}
      step={step ?? 1}
      aria-invalid={invalid || undefined}
      placeholder={placeholder}
      value={value === 0 ? "" : String(value)}
      onChange={(e) => {
        const n = e.target.value === "" ? 0 : Number(e.target.value);
        onChange(Number.isNaN(n) ? 0 : n);
      }}
      className={cx(inputCls, "tabular")}
    />
  );
}
