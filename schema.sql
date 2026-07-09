-- Kaima Database Schema
-- Run in Supabase SQL Editor

-- ── JOBS table ───────────────────────────────────────────────
create table if not exists kaima_jobs (
  id              uuid default gen_random_uuid() primary key,
  client_address  text not null,
  client_nametag  text,
  service_type    text not null,
  prompt          text not null,
  status          text not null default 'received',
  price           integer not null default 50,
  result          text,
  tx_id           text,
  invoice_sent_at timestamptz,
  paid_at         timestamptz,
  completed_at    timestamptz,
  created_at      timestamptz default now()
);

-- ── MESSAGES table ───────────────────────────────────────────
create table if not exists kaima_messages (
  id              uuid default gen_random_uuid() primary key,
  job_id          uuid references kaima_jobs(id) on delete cascade,
  direction       text not null, -- 'inbound' | 'outbound'
  from_addr       text,
  to_addr         text,
  content         text not null,
  msg_type        text default 'text', -- 'job_request'|'invoice'|'delivery'|'text'
  created_at      timestamptz default now()
);

-- ── RLS ──────────────────────────────────────────────────────
alter table kaima_jobs     enable row level security;
alter table kaima_messages enable row level security;

create policy "Public read kaima_jobs"     on kaima_jobs     for select using (true);
create policy "Public insert kaima_jobs"   on kaima_jobs     for insert with check (true);
create policy "Public update kaima_jobs"   on kaima_jobs     for update using (true);
create policy "Public read kaima_messages" on kaima_messages for select using (true);
create policy "Public insert kaima_messages" on kaima_messages for insert with check (true);

-- ── INDEXES ──────────────────────────────────────────────────
create index if not exists kaima_jobs_status_idx  on kaima_jobs(status);
create index if not exists kaima_jobs_client_idx  on kaima_jobs(client_address);
create index if not exists kaima_msgs_job_idx     on kaima_messages(job_id);
