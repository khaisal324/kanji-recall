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
