-- ============================================================
-- SETMAP BAND — Schema Update
-- Execute este SQL no SQL Editor do Supabase (após schema.sql).
-- ============================================================

-- ─── SETLISTS ───────────────────────────────────────────────────────────────
create table if not exists public.setlists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid    not null references auth.users(id) on delete cascade,
  name        text    not null,
  description text    not null default '',
  date        text    not null default '',
  song_ids    text[]  not null default '{}',
  notes       text    not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.setlists enable row level security;

create policy "setlists: own data" on public.setlists
  for all using (auth.uid() = user_id);

create trigger setlists_updated_at
  before update on public.setlists
  for each row execute function public.set_updated_at();

-- ─── SONGS: adicionar campo reference_url ──────────────────────────────────
alter table public.songs
  add column if not exists reference_url text;

-- ─── SONGS: política de leitura pública (para compartilhamento por link) ──
-- Qualquer pessoa com o ID da música pode ler (sem autenticação).
-- Writes ainda exigem auth.uid() = user_id (policy existente cobre isso).
create policy "songs: public read" on public.songs
  for select using (true);

-- ─── SNAPSHOTS: política de leitura pública (para compartilhamento) ────────
create policy "snapshots: public read" on public.snapshots
  for select using (true);
