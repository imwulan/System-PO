"use client";

import { useState } from "react";
import { getDb } from "@/lib/data/client";
import { Field, IconSate, btn, cx, inputCls } from "./ui";

/** Satu akun bersama untuk keluarga/pegawai. Akun dibuat pemilik di dashboard Supabase (pendaftaran umum dimatikan). */
export function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Isi email dan kata sandi");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error: err } = await getDb().auth.signInWithPassword({ email: email.trim(), password });
      if (err) setError(err.status && err.status >= 500 ? "Server sedang bermasalah, coba lagi sebentar" : "Email atau kata sandi salah");
    } catch {
      setError("Tidak bisa terhubung ke server. Cek sinyal internet lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col px-6 pb-10 pt-[12dvh]">
      {/* sampul buku pesanan */}
      <IconSate className="size-16 -rotate-6 text-ember" />
      <p className="mt-5 text-[15px] italic text-ink2">Sate Beringin Pak Mail</p>
      <h1 className="font-judul text-[44px] font-bold leading-[1.02]">
        Buku
        <br />
        Pesanan
      </h1>
      <p className="mb-10 mt-3 border-t-2 border-ink pt-3 text-[15px] text-ink2">Buat keluarga dan pegawai warung. Masuk dulu baru bisa lihat dan catat pesanan.</p>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="Email" htmlFor="l-email">
          <input id="l-email" type="email" autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Kata sandi" htmlFor="l-pass" error={error ?? undefined}>
          <input id="l-pass" type="password" autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error || undefined} />
        </Field>
        <button type="submit" disabled={busy} className={cx(btn.primary, "font-judul mt-2 min-h-12 w-full text-[18px]")} data-testid="login">
          {busy ? "Sebentar…" : "Masuk"}
        </button>
      </form>
      <p className="mt-6 text-[13px] text-ink3">Lupa kata sandi? Tanya yang pegang akun warung.</p>
    </main>
  );
}
