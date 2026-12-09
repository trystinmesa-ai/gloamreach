-- Gloamreach cloud backup. Paste into Supabase: SQL Editor -> New query -> Run.
-- Uses the same Supabase project (and the same login) as Tally and Pocket Meadow.
-- One row per account holding long-term progress only (unlocks, Bond, Vigils, compendium, run history).
-- Runs in progress stay on the device, so a run can't be replayed from another copy.

create table if not exists public.gloam_progress (
  user_id    uuid        primary key default auth.uid() references auth.users (id) on delete cascade,
  data       jsonb       not null,
  updated_at timestamptz not null default now()
);

revoke all on public.gloam_progress from anon;
grant select, insert, update, delete on public.gloam_progress to authenticated;

alter table public.gloam_progress enable row level security;

drop policy if exists "own progress: read"   on public.gloam_progress;
drop policy if exists "own progress: insert" on public.gloam_progress;
drop policy if exists "own progress: update" on public.gloam_progress;
drop policy if exists "own progress: delete" on public.gloam_progress;

create policy "own progress: read"   on public.gloam_progress for select to authenticated using ((select auth.uid()) = user_id);
create policy "own progress: insert" on public.gloam_progress for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own progress: update" on public.gloam_progress for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own progress: delete" on public.gloam_progress for delete to authenticated using ((select auth.uid()) = user_id);

create or replace function public.gloam_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists gloam_touch on public.gloam_progress;
create trigger gloam_touch before insert or update on public.gloam_progress
  for each row execute function public.gloam_touch();
