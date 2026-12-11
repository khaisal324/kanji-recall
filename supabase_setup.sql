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
