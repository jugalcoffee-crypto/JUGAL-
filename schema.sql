-- Run this once in your Supabase project's SQL editor (Project > SQL Editor > New query).
-- It creates one small table that stores the app's shared data
-- (orders, coffee types, inventory transactions, notifications) as JSON,
-- keyed by name — mirroring how the app already organizes its data.

create table if not exists kv_store (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table kv_store enable row level security;

-- The app has no login system — everyone with the URL shares one board,
-- the same way a shared spreadsheet or whiteboard works. These policies
-- let the app's public (anon) key read and write this table.
-- If you later add staff logins, tighten these policies accordingly.
create policy "Public can read kv_store"
  on kv_store for select
  using (true);

create policy "Public can insert kv_store"
  on kv_store for insert
  with check (true);

create policy "Public can update kv_store"
  on kv_store for update
  using (true)
  with check (true);
