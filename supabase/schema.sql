-- ============================================================
-- SETMAP BAND — Supabase Schema
-- Execute este SQL no SQL Editor do seu projeto Supabase.
-- ============================================================

-- Extensão para UUIDs
create extension if not exists "uuid-ossp";

-- ─── PROFILES ───────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text    not null default '',
  role        text    not null default 'Músico',
  band_name   text    not null default 'Minha Banda',
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ─── SONGS ──────────────────────────────────────────────────────────────────
-- 'blocks' armazena o arranjo completo como JSON (simples e performático para MVP).
-- Para um modelo normalizado, use a tabela arrangement_blocks abaixo.
create table if not exists public.songs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid    not null references auth.users(id) on delete cascade,
  title       text    not null,
  artist      text    not null default '',
  key         text    not null default 'C',
  bpm         integer not null default 70,
  duration    text    not null default '—',
  notes       text,
  blocks      jsonb   not null default '[]', -- ArrangementBlock[] serializado
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ─── ARRANGEMENT_BLOCKS (normalizado — opcional) ────────────────────────────
-- Use apenas se quiser consultar blocos individualmente.
create table if not exists public.arrangement_blocks (
  id           uuid primary key default gen_random_uuid(),
  song_id      uuid    not null references public.songs(id) on delete cascade,
  type         text    not null default 'VERSE'
                         check (type in ('INTRO','VERSE','PRE','CHORUS','BRIDGE','MINISTRAÇÃO','INSTRUMENTAL','OUTRO')),
  label        text,
  bars         integer not null default 8,
  key          text    not null default 'C',
  bpm          integer not null default 70,
  dynamic      text    not null default 'mid'
                         check (dynamic in ('quiet','soft','mid','strong','peak')),
  note         text,
  instruments  text[]  not null default '{}',
  click        boolean not null default true,
  playback     boolean not null default false,
  lyrics       text[]  not null default '{}', -- linhas da letra
  order_index  integer not null default 0,
  created_at   timestamptz not null default now()
);

-- ─── SNAPSHOTS ──────────────────────────────────────────────────────────────
create table if not exists public.snapshots (
  id               uuid primary key default gen_random_uuid(),
  song_id          uuid    not null references public.songs(id) on delete cascade,
  user_id          uuid    not null references auth.users(id) on delete cascade,
  label            text    not null,
  version          text    not null,
  blocks_snapshot  jsonb   not null default '[]', -- cópia completa dos blocos
  created_at       timestamptz not null default now()
);

-- ─── ACTIVITY LOGS ──────────────────────────────────────────────────────────
create table if not exists public.activity_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete set null,
  who         text not null,
  what        text not null,
  target      text not null,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles          enable row level security;
alter table public.songs             enable row level security;
alter table public.arrangement_blocks enable row level security;
alter table public.snapshots         enable row level security;
alter table public.activity_logs     enable row level security;

-- Profiles
create policy "profiles: own data" on public.profiles
  for all using (auth.uid() = id);

-- Songs
create policy "songs: own data" on public.songs
  for all using (auth.uid() = user_id);

-- Blocks (via song ownership)
create policy "blocks: own songs" on public.arrangement_blocks
  for all using (
    exists (select 1 from public.songs s where s.id = song_id and s.user_id = auth.uid())
  );

-- Snapshots
create policy "snapshots: own data" on public.snapshots
  for all using (auth.uid() = user_id);

-- Activity logs
create policy "activity: read all" on public.activity_logs
  for select using (true);

create policy "activity: insert own" on public.activity_logs
  for insert with check (user_id = auth.uid() or user_id is null);

-- ============================================================
-- TRIGGERS
-- ============================================================

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger songs_updated_at
  before update on public.songs
  for each row execute function public.set_updated_at();

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-criar profile quando usuário se registra
create or replace function public.on_auth_user_created()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, name, role, band_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'Músico'),
    coalesce(new.raw_user_meta_data->>'band_name', 'Minha Banda')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.on_auth_user_created();

-- ============================================================
-- REALTIME (opcional — ative nas tabelas desejadas no painel)
-- ============================================================
-- No painel Supabase → Database → Replication → habilite:
--   public.songs, public.arrangement_blocks, public.snapshots
