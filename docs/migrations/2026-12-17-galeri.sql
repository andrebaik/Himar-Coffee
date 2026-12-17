-- Galeri foto Himar (dikelola admin). Jalankan sekali di SQL Editor Supabase.
begin;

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

commit;
