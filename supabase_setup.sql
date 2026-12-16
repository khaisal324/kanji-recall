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
create schema if not exists kanji_pvp;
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
-- Definisi disalin dari database aktif. Tidak menjatuhkan fungsi yang ada.
create or replace function public.kanji_track(p_events jsonb)
returns integer language plpgsql security definer set search_path to 'pg_catalog','analytics' as $function$
declare uid uuid:=auth.uid();item jsonb;n int:=0;dev text;
begin
  if p_events is null or jsonb_typeof(p_events)<>'array' then raise exception 'Format tidak valid';end if;
  if jsonb_array_length(p_events)>40 then raise exception 'Terlalu banyak event';end if;
  for item in select * from jsonb_array_elements(p_events) loop
    dev:=left(coalesce(item->>'device',''),64);
    if length(dev)<8 then continue;end if;
    insert into analytics.events(user_id,device_id,name,props)
      values(uid,dev,left(coalesce(item->>'name','unknown'),48),
             case when jsonb_typeof(item->'props')='object' then item->'props' else '{}'::jsonb end);
    n:=n+1;
  end loop;
  return n;
end $function$;

create or replace function public.kanji_feedback_submit(p_rating integer, p_reasons text[] default '{}'::text[], p_comment text default null::text, p_device text default ''::text, p_context jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog','analytics' as $function$
declare uid uuid:=auth.uid();dev text:=left(coalesce(p_device,''),64);
begin
  if length(dev)<8 then raise exception 'Perangkat tidak dikenal';end if;
  if p_rating is null or p_rating<1 or p_rating>5 then raise exception 'Rating 1–5';end if;
  insert into analytics.feedback(user_id,device_id,rating,reasons,comment,context)
    values(uid,dev,p_rating,coalesce(p_reasons,'{}'),nullif(left(coalesce(p_comment,''),600),''),coalesce(p_context,'{}'::jsonb));
  insert into analytics.survey_state(device_id,last_submitted_at,last_shown_at)
    values(dev,clock_timestamp(),clock_timestamp())
    on conflict(device_id) do update set last_submitted_at=clock_timestamp();
  return jsonb_build_object('ok',true);
end $function$;

create or replace function public.kanji_survey_touch(p_device text,p_kind text default 'shown'::text)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog','analytics' as $function$
declare dev text:=left(coalesce(p_device,''),64);
begin
  if length(dev)<8 then raise exception 'Perangkat tidak dikenal';end if;
  insert into analytics.survey_state(device_id,last_shown_at,dismiss_count)
    values(dev,case when p_kind='shown' then clock_timestamp() end,case when p_kind='dismiss' then 1 else 0 end)
    on conflict(device_id) do update set
      last_shown_at=case when p_kind='shown' then clock_timestamp() else analytics.survey_state.last_shown_at end,
      dismiss_count=analytics.survey_state.dismiss_count+case when p_kind='dismiss' then 1 else 0 end;
  return jsonb_build_object('ok',true);
end $function$;

create or replace function public.kanji_survey_due(p_device text)
returns boolean language sql stable security definer set search_path to 'pg_catalog','analytics' as $function$
  select coalesce((select (last_shown_at is null or last_shown_at <= clock_timestamp()-interval '14 days') and (last_submitted_at is null or last_submitted_at <= clock_timestamp()-interval '14 days') from analytics.survey_state where device_id=left(coalesce(p_device,''),64)),true);
$function$;

create or replace function public.kanji_analytics_overview(p_days integer default 30)
returns jsonb language plpgsql security definer set search_path to 'public','pg_catalog','analytics','kanji_pvp' as $function$
declare uid uuid:=auth.uid();since timestamptz:=clock_timestamp()-(coalesce(p_days,30)||' days')::interval;res jsonb;funnel jsonb;ret jsonb;fbjson jsonb;
begin
  if uid is null then raise exception 'Silakan masuk';end if;
  if not exists(select 1 from kanji_pvp.admins a where a.user_id=uid) then raise exception 'Hanya admin';end if;
  select jsonb_build_object(
    'days',coalesce(p_days,30),
    'events',(select count(*) from analytics.events e where e.created_at>=since),
    'devices',(select count(distinct e.device_id) from analytics.events e where e.created_at>=since),
    'dau',(select count(distinct e.device_id) from analytics.events e where e.created_at>=current_date),
    'wau',(select count(distinct e.device_id) from analytics.events e where e.created_at>=clock_timestamp()-interval '7 days'),
    'accounts',(select count(distinct e.user_id) from analytics.events e where e.created_at>=since and e.user_id is not null),
    'sessions',(select count(distinct e.props->>'sid') from analytics.events e where e.created_at>=since and e.name='session_end'),
    'active_avg_s',(select round(avg((e.props->>'active_s')::numeric)) from analytics.events e where e.created_at>=since and e.name='session_end' and e.props ? 'active_s'),
    'total_avg_s',(select round(avg((e.props->>'total_s')::numeric)) from analytics.events e where e.created_at>=since and e.name='session_end' and e.props ? 'total_s'),
    'clicks',(select count(*) from analytics.events e where e.created_at>=since and e.name='button'),
    'per_day',(select coalesce(jsonb_agg(jsonb_build_object('day',dd,'devices',nn) order by dd),'[]'::jsonb) from (select e.created_at::date dd,count(distinct e.device_id) nn from analytics.events e where e.created_at>=since group by 1) x),
    'top_events',(select coalesce(jsonb_agg(jsonb_build_object('name',nm,'n',nn,'dev',dv) order by nn desc),'[]'::jsonb) from (select e.name nm,count(*) nn,count(distinct e.device_id) dv from analytics.events e where e.created_at>=since group by 1 order by nn desc limit 12) y),
    'screens',(select coalesce(jsonb_agg(jsonb_build_object('name',sc,'n',nn) order by nn desc),'[]'::jsonb) from (select e.props->>'screen' sc,count(*) nn from analytics.events e where e.created_at>=since and e.name='screen' group by 1 order by nn desc) z),
    'buttons',(select coalesce(jsonb_agg(jsonb_build_object('id',bt,'n',nn) order by nn desc),'[]'::jsonb) from (select e.props->>'btn' bt,count(*) nn from analytics.events e where e.created_at>=since and e.name='button' and e.props ? 'btn' group by 1 order by nn desc limit 40) b)
  ) into res;
  select jsonb_build_object('start',count(*) filter(where e.name='quiz_start'),'finish',count(*) filter(where e.name='quiz_end'),'learn',count(*) filter(where e.name='learn_start'),'learn_finish',count(*) filter(where e.name='learn_finish'),'pvp',count(*) filter(where e.name='pvp_open')) into funnel from analytics.events e where e.created_at>=since;
  select jsonb_build_object('count',coalesce(sum(q.cnt),0),'avg',coalesce(round((sum(q.rating*q.cnt)/nullif(sum(q.cnt),0))::numeric,2),0),'dist',coalesce(jsonb_object_agg(q.rating,q.cnt),'{}'::jsonb)) into fbjson from (select f.rating,count(*) cnt from analytics.feedback f where f.created_at>=since group by 1) q;
  select jsonb_build_object(
    'd1',coalesce(round(100.0*(select count(distinct e2.device_id) from analytics.events e2 where e2.created_at::date=since::date+1 and e2.device_id in (select distinct e1.device_id from analytics.events e1 where e1.created_at::date=since::date))/nullif((select count(distinct e1.device_id) from analytics.events e1 where e1.created_at::date=since::date),0)),0),
    'd7',coalesce(round(100.0*(select count(distinct e2.device_id) from analytics.events e2 where e2.created_at::date=since::date+7 and e2.device_id in (select distinct e1.device_id from analytics.events e1 where e1.created_at::date=since::date))/nullif((select count(distinct e1.device_id) from analytics.events e1 where e1.created_at::date=since::date),0)),0)
  ) into ret;
  return res || jsonb_build_object('funnel',funnel,'feedback',fbjson,'retention',ret);
end $function$;

grant execute on function public.kanji_track(jsonb) to anon, authenticated;
grant execute on function public.kanji_feedback_submit(integer,text[],text,text,jsonb) to anon, authenticated;
grant execute on function public.kanji_survey_touch(text,text) to anon, authenticated;
grant execute on function public.kanji_survey_due(text) to anon, authenticated;
grant execute on function public.kanji_analytics_overview(integer) to authenticated;
-- Overview juga memeriksa auth.uid() terhadap kanji_pvp.admins.
