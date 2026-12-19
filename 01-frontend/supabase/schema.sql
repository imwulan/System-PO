-- Skema PO Sate Beringin. Jalankan di Supabase: SQL Editor > New query > paste > Run.
-- Akses data lewat login Supabase Auth (lihat docs/integrasi.md). Peran terpisah (mis. admin vs staf) belum ada.

create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  seq           bigint generated always as identity,
  nama          text not null check (length(trim(nama)) > 0),
  hp            text not null default '',
  items         jsonb not null default '[]'::jsonb,
  tanggal       date not null,
  jam           text not null check (jam ~ '^[0-2][0-9]:[0-5][0-9]$'),
  cara          text not null default 'ambil' check (cara in ('ambil','antar')),
  lokasi_ambil  text not null default 'warung' check (lokasi_ambil in ('rumah','warung')),
  pelaksana     text not null default '',
  alamat        text not null default '',
  wadah         text not null default 'kertas' check (wadah in ('kertas','craftbox','mika','styrofoam','thinwall')),
  biaya_packing integer not null default 0 check (biaya_packing >= 0),
  status_bayar  text not null default 'belum' check (status_bayar in ('belum','dp','lunas')),
  dp            integer not null default 0 check (dp >= 0),
  metode        text not null default '' check (metode in ('','cash','qris','transfer')),
  diinput_oleh  text not null default '',
  catatan       text not null default '',
  status        text not null default 'aktif' check (status in ('aktif','selesai','batal')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists orders_tanggal_jam_idx on public.orders (tanggal, jam);

-- Langganan notifikasi HP dan penanda pengingat yang sudah terkirim.
-- Hanya diakses server (service_role). Tanpa kebijakan anon = tidak bisa diakses dari browser.
create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create table if not exists public.sent_reminders (
  event_id text primary key,
  sent_at  timestamptz not null default now()
);

alter table public.orders enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.sent_reminders enable row level security;

-- Hanya pengguna yang sudah login (akun bersama keluarga) yang boleh membaca/menulis PO.
-- Pengguna tanpa login (anon) tidak punya akses sama sekali.
create policy "login select" on public.orders for select to authenticated using (true);
create policy "login insert" on public.orders for insert to authenticated with check (true);
create policy "login update" on public.orders for update to authenticated using (true) with check (true);
-- Sengaja tidak ada kebijakan delete: PO dibatalkan lewat status 'batal', bukan dihapus.

alter publication supabase_realtime add table public.orders;
