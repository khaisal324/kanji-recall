create schema if not exists kanji_pvp;
revoke all on schema kanji_pvp from public, anon, authenticated;
create table kanji_pvp.bank (id text primary key, day int not null, kanji text not null, reading text not null, meaning text not null);
create table kanji_pvp.rooms (id uuid primary key default gen_random_uuid(), code text unique not null, kind text not null check(kind in ('private','auto')), host uuid not null references auth.users(id), guest uuid references auth.users(id), days integer[] not null, created_at timestamptz not null default clock_timestamp(), started_at timestamptz, questions jsonb, check(host <> guest));
create table kanji_pvp.answers (room_id uuid not null references kanji_pvp.rooms(id) on delete cascade, player uuid not null references auth.users(id), question_index int not null check(question_index between 0 and 9), correct boolean not null, elapsed_ms integer not null, primary key(room_id,player,question_index));
create index on kanji_pvp.rooms(kind,created_at) where guest is null;
revoke all on all tables in schema kanji_pvp from public, anon, authenticated;
