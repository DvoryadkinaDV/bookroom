-- «Читальня»: таблица для синхронизации.
-- Вставь целиком в Supabase → SQL Editor и нажми Run. Запускать можно повторно.
-- У каждого пользователя одна строка — его комната. Чужие строки никто не видит и не может изменить.

create table if not exists public.rooms (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.rooms enable row level security;

drop policy if exists "rooms: read own"   on public.rooms;
drop policy if exists "rooms: insert own" on public.rooms;
drop policy if exists "rooms: update own" on public.rooms;
drop policy if exists "rooms: delete own" on public.rooms;

create policy "rooms: read own"   on public.rooms for select to authenticated using ((select auth.uid()) = user_id);
create policy "rooms: insert own" on public.rooms for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "rooms: update own" on public.rooms for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "rooms: delete own" on public.rooms for delete to authenticated using ((select auth.uid()) = user_id);

revoke all on public.rooms from anon;
grant select, insert, update, delete on public.rooms to authenticated;
