-- Jalankan sekali di Supabase SQL Editor.
create table if not exists public.kanji_quiz_events (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  payload jsonb not null
);
alter table public.kanji_quiz_events enable row level security;
grant select, insert, delete on public.kanji_quiz_events to authenticated;
drop policy if exists "Read own quiz events" on public.kanji_quiz_events;
create policy "Read own quiz events" on public.kanji_quiz_events for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Insert own quiz events" on public.kanji_quiz_events;
create policy "Insert own quiz events" on public.kanji_quiz_events for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Delete own quiz events" on public.kanji_quiz_events;
create policy "Delete own quiz events" on public.kanji_quiz_events for delete to authenticated using ((select auth.uid()) = user_id);
create index if not exists kanji_quiz_events_user_created_idx on public.kanji_quiz_events (user_id, created_at);

-- ==== Pembaruan 2026-12: reset papan peringkat + nonaktifkan ruang aktif ====
-- Jalankan di Supabase SQL editor. Tabel admin & riwayat reset.
create table if not exists kanji_pvp.admins(user_id uuid primary key references auth.users(id) on delete cascade, added_at timestamptz not null default clock_timestamp(), note text);
alter table kanji_pvp.admins enable row level security;
revoke all on kanji_pvp.admins from anon, authenticated;
create table if not exists kanji_pvp.board_resets(id bigserial primary key, reset_at timestamptz not null default clock_timestamp(), by_user uuid, note text);
alter table kanji_pvp.board_resets enable row level security;
revoke all on kanji_pvp.board_resets from anon, authenticated;
grant select on kanji_pvp.board_resets to anon, authenticated;
-- Daftarkan admin (ganti dengan user id pemilik):
-- insert into kanji_pvp.admins(user_id,note) values ('<USER_ID>','Pemilik aplikasi');
-- Fungsi kanji_admin_reset_board(boolean) dan kanji_board_status() didefinisikan
-- lewat migrasi Supabase proyek ini (lihat README "Panel admin reset papan peringkat").

-- ==== Pembaruan 2026-12: telemetri + survey (schema analytics) ====
create schema if not exists analytics;
create table if not exists analytics.events(
  id bigserial primary key,
  user_id uuid,
  device_id text not null,
  name text not null check (char_length(name)<=48),
  props jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default clock_timestamp());
create index if not exists analytics_events_created_idx on analytics.events(created_at);
create index if not exists analytics_events_name_idx on analytics.events(name, created_at);
create index if not exists analytics_events_device_idx on analytics.events(device_id, created_at);
create table if not exists analytics.feedback(
  id bigserial primary key,
  user_id uuid,
  device_id text,
  rating int not null check (rating between 1 and 5),
  reasons text[] not null default '{}',
  comment text check (char_length(comment)<=600),
  context jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default clock_timestamp());
create table if not exists analytics.survey_state(
  device_id text primary key,
  last_shown_at timestamptz,
  last_submitted_at timestamptz,
  dismiss_count int not null default 0);
alter table analytics.events enable row level security;
alter table analytics.feedback enable row level security;
alter table analytics.survey_state enable row level security;
revoke all on analytics.events, analytics.feedback, analytics.survey_state from anon, authenticated;
-- Semua akses lewat RPC security definer di bawah ini (client tidak bisa membaca tabel).
create or replace function public.kanji_track(p_events jsonb)
returns void language plpgsql security definer set search_path to 'pg_catalog','analytics'
as $$
declare e jsonb;
begin
  if jsonb_typeof(p_events)<>'array' or jsonb_array_length(p_events)>40 then raise exception 'payload salah'; end if;
  for e in select * from jsonb_array_elements(p_events) loop
    if char_length(coalesce(e->>'device','')) between 8 and 64 then
      insert into analytics.events(user_id,device_id,name,props)
      values(auth.uid(),e->>'device',left(coalesce(e->>'name','event'),48),coalesce(e->'props','{}'::jsonb));
    end if;
  end loop;
end $$;
grant execute on function public.kanji_track(jsonb) to anon, authenticated;
-- Lihat README untuk `kanji_feedback_submit`, `kanji_survey_touch`, `kanji_survey_due`
-- dan `kanji_analytics_overview` (salin dari proyek; sudah terpasang di database).
