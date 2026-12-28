-- Hospital labels belong to the signed-in doctor and may be reused on recordings.
create table if not exists public.doctor_hospitals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 160),
  created_at timestamptz not null default now(),
  constraint doctor_hospitals_user_name_unique unique (user_id, name)
);

alter table public.doctor_hospitals enable row level security;

drop policy if exists "Users can read their own hospitals" on public.doctor_hospitals;
create policy "Users can read their own hospitals"
  on public.doctor_hospitals for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own hospitals" on public.doctor_hospitals;
create policy "Users can create their own hospitals"
  on public.doctor_hospitals for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own hospitals" on public.doctor_hospitals;
create policy "Users can update their own hospitals"
  on public.doctor_hospitals for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own hospitals" on public.doctor_hospitals;
create policy "Users can delete their own hospitals"
  on public.doctor_hospitals for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.doctor_hospitals from anon;
grant select, insert, update, delete on public.doctor_hospitals to authenticated;

alter table public.recording_sessions
  add column if not exists hospital_name text;

create index if not exists recording_sessions_user_hospital_idx
  on public.recording_sessions (user_id, hospital_name);

notify pgrst, 'reload schema';
