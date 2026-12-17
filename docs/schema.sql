-- Himar Coffee Garut - Database Schema Reference
-- Skema ini sudah dijalankan di Supabase. File ini hanya sebagai referensi.

-- Tabel menu
CREATE TABLE IF NOT EXISTS menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL CHECK (price >= 0),
  category TEXT NOT NULL,
  variants JSONB NOT NULL DEFAULT '[]',
  image_url TEXT,
  is_featured BOOLEAN DEFAULT FALSE,
  is_available BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabel event
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  event_date TIMESTAMPTZ NOT NULL,
  location TEXT,
  image_url TEXT,
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabel log chat
CREATE TABLE IF NOT EXISTS chat_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  user_message TEXT NOT NULL,
  intent TEXT,
  confidence NUMERIC(5,4),
  bot_response TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabel sales (dipakai tim Data Science, backend tidak menyentuh)
CREATE TABLE IF NOT EXISTS sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_name TEXT NOT NULL,
  category TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  total_amount INTEGER NOT NULL,
  transaction_date TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tabel pesanan (Amandemen v2: checkout online + Himar Delivery)
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  fulfillment_type TEXT NOT NULL CHECK (fulfillment_type IN ('pickup','delivery','out_of_town','dine_in')),
  fulfillment_status TEXT NOT NULL DEFAULT 'waiting'
    CHECK (fulfillment_status IN ('waiting','preparing','ready','delivering','completed')),
  delivery_address TEXT,
  delivery_map_url TEXT,
  table_number INTEGER,
  note TEXT,
  items JSONB NOT NULL DEFAULT '[]',
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  delivery_fee INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','paid','failed','expired','cancelled')),
  midtrans_transaction_id TEXT,
  midtrans_payment_type TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabel pengaturan toko (v2.6: toggle on/off Himar Delivery & Order Luar Kota)
CREATE TABLE IF NOT EXISTS store_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;

-- Migrasi inkremental v2.5 (jalankan di SQL Editor Supabase bila tabel orders sudah dibuat sebelumnya):
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS fulfillment_status TEXT NOT NULL DEFAULT 'waiting'
  CHECK (fulfillment_status IN ('waiting','preparing','ready','delivering','completed'));

-- Migrasi inkremental v2.6 (jalankan di SQL Editor Supabase):
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_fulfillment_type_check;
ALTER TABLE orders
  ADD CONSTRAINT orders_fulfillment_type_check
  CHECK (fulfillment_type IN ('pickup','delivery','out_of_town','dine_in'));

-- Migrasi inkremental v2.7 (pesan dari meja, jalankan di SQL Editor Supabase):
create table if not exists dining_tables (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique check (number between 1 and 999),
  code text not null unique check (code ~ '^[a-z0-9]{8}$'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table dining_tables enable row level security;

alter table orders add column if not exists table_number integer;
alter table orders alter column customer_phone drop not null;

alter table orders drop constraint if exists orders_fulfillment_type_check;
alter table orders add constraint orders_fulfillment_type_check
  check (fulfillment_type in ('pickup','delivery','out_of_town','dine_in'));

alter table orders drop constraint if exists orders_table_number_check;
alter table orders add constraint orders_table_number_check
  check ((fulfillment_type = 'dine_in') = (table_number is not null));

alter table orders drop constraint if exists orders_customer_phone_check;
alter table orders add constraint orders_customer_phone_check
  check (fulfillment_type = 'dine_in' or customer_phone is not null);

create index if not exists orders_active_queue_idx on orders (paid_at)
  where status = 'paid' and fulfillment_status <> 'completed';

-- RLS aktif di semua tabel; backend memakai secret key (bypass RLS)
-- Storage: bucket publik 'menu-images'

-- Galeri foto (docs/migrations/2026-12-17-galeri.sql)
create table if not exists gallery_photos (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text check (caption is null or char_length(caption) <= 120),
  category text not null default 'kedai' check (category in ('kedai','menu','event')),
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table gallery_photos enable row level security;

create index if not exists gallery_photos_public_idx
  on gallery_photos (category, sort_order) where is_visible;
