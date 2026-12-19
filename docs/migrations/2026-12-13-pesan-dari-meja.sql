begin;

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

commit;
