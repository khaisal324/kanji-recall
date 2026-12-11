create or replace function kanji_pvp.begin_room(rid uuid) returns void language plpgsql security definer set search_path = pg_catalog, kanji_pvp as $$
declare choices jsonb; selected_days integer[];
begin
 select days into selected_days from kanji_pvp.rooms where id=rid for update;
 select jsonb_agg(id) into choices from (select id from kanji_pvp.bank where day=any(selected_days) order by random() limit 10) x;
 if jsonb_array_length(choices)<10 then raise exception 'Materi yang dipilih harus memiliki minimal 10 soal'; end if;
 update kanji_pvp.rooms set questions=choices,started_at=clock_timestamp()+interval '5 seconds' where id=rid;
end $$;
create or replace function public.kanji_pvp_match(p_mode text,p_days integer[] default null,p_code text default null) returns jsonb language plpgsql security definer set search_path=pg_catalog,kanji_pvp as $$
declare uid uuid:=auth.uid(); r kanji_pvp.rooms%rowtype; c text; selected integer[];
begin
 if uid is null then raise exception 'Silakan login terlebih dahulu'; end if;
 if p_mode not in ('create','join','auto') then raise exception 'Mode tidak dikenal'; end if;
 perform pg_advisory_xact_lock(1752028127);
 if p_mode='join' then
  select * into r from kanji_pvp.rooms where code=upper(trim(p_code)) and kind='private' and created_at>clock_timestamp()-interval '30 minutes' for update;
  if not found then raise exception 'Kode ruangan tidak ditemukan atau sudah kedaluwarsa'; end if;
  if r.host=uid then return jsonb_build_object('room_id',r.id,'code',r.code); end if;
  if r.guest is not null then raise exception 'Ruangan sudah penuh'; end if;
  update kanji_pvp.rooms set guest=uid where id=r.id;
  perform kanji_pvp.begin_room(r.id);
  return jsonb_build_object('room_id',r.id,'code',r.code);
 end if;
 if p_mode='auto' then
  select * into r from kanji_pvp.rooms where kind='auto' and host<>uid and guest is null and created_at>clock_timestamp()-interval '5 minutes' order by created_at for update skip locked limit 1;
  if found then update kanji_pvp.rooms set guest=uid where id=r.id;perform kanji_pvp.begin_room(r.id);return jsonb_build_object('room_id',r.id,'code',r.code);end if;
  select * into r from kanji_pvp.rooms where kind='auto' and host=uid and guest is null and created_at>clock_timestamp()-interval '5 minutes' order by created_at desc limit 1;
  if found then return jsonb_build_object('room_id',r.id,'code',r.code);end if;
  select array_agg(distinct day order by day) into selected from kanji_pvp.bank;
 else
  select array_agg(distinct d order by d) into selected from unnest(p_days) as t(d) where exists (select 1 from kanji_pvp.bank b where b.day=d);
  if selected is null or (select count(*) from kanji_pvp.bank where day=any(selected))<10 then raise exception 'Pilih hari dengan minimal 10 kosakata';end if;
 end if;
 loop c:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));exit when not exists (select 1 from kanji_pvp.rooms where code=c);end loop;
 insert into kanji_pvp.rooms(code,kind,host,days) values(c,case when p_mode='auto' then 'auto' else 'private' end,uid,selected) returning * into r;
 return jsonb_build_object('room_id',r.id,'code',r.code);
end $$;
create or replace function public.kanji_pvp_submit(p_room uuid,p_index integer,p_answer text) returns jsonb language plpgsql security definer set search_path=pg_catalog,kanji_pvp as $$
declare r kanji_pvp.rooms%rowtype; uid uuid:=auth.uid(); bankrow kanji_pvp.bank%rowtype; current_index int; ms int; good boolean;
begin
 select * into r from kanji_pvp.rooms where id=p_room;
 if not found or uid is null or (uid<>r.host and uid is distinct from r.guest) then raise exception 'Tidak memiliki akses ke ruangan';end if;
 if r.started_at is null or clock_timestamp()<r.started_at then raise exception 'Pertandingan belum dimulai';end if;
 current_index:=floor(extract(epoch from (clock_timestamp()-r.started_at))/15)::int;
 if current_index<0 or current_index>9 or current_index<>p_index then raise exception 'Waktu soal sudah habis';end if;
 if length(p_answer)>100 then raise exception 'Jawaban terlalu panjang';end if;
 select * into bankrow from kanji_pvp.bank where id=r.questions->>p_index;
 select exists(select 1 from regexp_split_to_table(bankrow.reading,'[、,／/]') alt where regexp_replace(alt,'[[:space:]～〜~]','','g')=regexp_replace(p_answer,'[[:space:]～〜~]','','g')) into good;
 ms:=greatest(0,least(15000,(extract(epoch from (clock_timestamp()-(r.started_at + (p_index*interval '15 seconds'))))*1000)::int));
 insert into kanji_pvp.answers values(p_room,uid,p_index,good,ms) on conflict do nothing;
 if not found then raise exception 'Jawaban soal ini sudah dikirim';end if;
 return jsonb_build_object('accepted',true);
end $$;
create or replace function public.kanji_pvp_state(p_room uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,kanji_pvp as $$
declare r kanji_pvp.rooms%rowtype; uid uuid:=auth.uid(); nowts timestamptz:=clock_timestamp(); qi integer; b kanji_pvp.bank%rowtype; mine integer; theirs integer; myms bigint; theirms bigint; detail jsonb;
begin
 select * into r from kanji_pvp.rooms where id=p_room;
 if not found or uid is null or (uid<>r.host and uid is distinct from r.guest) then raise exception 'Tidak memiliki akses ke ruangan';end if;
 if r.started_at is null then return jsonb_build_object('status','waiting','code',r.code,'kind',r.kind,'is_host',uid=r.host,'days',r.days,'server_now',nowts);end if;
 if nowts<r.started_at then return jsonb_build_object('status','countdown','code',r.code,'seconds',ceil(extract(epoch from (r.started_at-nowts))),'server_now',nowts);end if;
 qi:=floor(extract(epoch from (nowts-r.started_at))/15)::int;
 if qi<10 then
  select * into b from kanji_pvp.bank where id=r.questions->>qi;
  return jsonb_build_object('status','playing','index',qi,'total',10,'kanji',b.kanji,'day',b.day,'remaining',greatest(0,ceil(extract(epoch from (r.started_at+(qi+1)*interval '15 seconds'-nowts)))),'answered',exists(select 1 from kanji_pvp.answers where room_id=r.id and player=uid and question_index=qi),'server_now',nowts);
 end if;
 select count(*) filter (where correct),coalesce(sum(elapsed_ms) filter (where correct),0) into mine,myms from kanji_pvp.answers where room_id=r.id and player=uid;
 select count(*) filter (where correct),coalesce(sum(elapsed_ms) filter (where correct),0) into theirs,theirms from kanji_pvp.answers where room_id=r.id and player=case when uid=r.host then r.guest else r.host end;
 select jsonb_agg(jsonb_build_object('kanji',b.kanji,'reading',b.reading,'meaning',b.meaning,'day',b.day,'correct',coalesce(a.correct,false),'answered',a.question_index is not null) order by q.ord) into detail from jsonb_array_elements_text(r.questions) with ordinality q(id,ord) join kanji_pvp.bank b on b.id=q.id left join kanji_pvp.answers a on a.room_id=r.id and a.player=uid and a.question_index=q.ord-1;
 return jsonb_build_object('status','finished','mine',mine,'theirs',theirs,'my_ms',myms,'their_ms',theirms,'results',detail,'server_now',nowts);
end $$;
create or replace function public.kanji_pvp_cancel(p_room uuid) returns boolean language plpgsql security definer set search_path=pg_catalog,kanji_pvp as $$
begin if auth.uid() is null then raise exception 'Silakan login'; end if;delete from kanji_pvp.rooms where id=p_room and host=auth.uid() and guest is null;return found;end $$;
revoke all on function kanji_pvp.begin_room(uuid) from public;
revoke all on function public.kanji_pvp_match(text,integer[],text),public.kanji_pvp_submit(uuid,integer,text),public.kanji_pvp_state(uuid),public.kanji_pvp_cancel(uuid) from public,anon;
grant execute on function public.kanji_pvp_match(text,integer[],text),public.kanji_pvp_submit(uuid,integer,text),public.kanji_pvp_state(uuid),public.kanji_pvp_cancel(uuid) to authenticated;
