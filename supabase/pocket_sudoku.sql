-- Pocket Sudoku: accounts sync. Run once in Supabase → SQL Editor (same project as SudokuPro).
-- Leaves SudokuPro's own table (game_states) untouched.

-- The game in progress, one per account.
create table if not exists public.pocket_saves (
  user_id    uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  game       jsonb not null check (pg_column_size(game) < 16384),
  updated_at timestamptz not null default now()
);

-- Every solved game. The app shows the best 10 per level.
create table if not exists public.pocket_scores (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade default auth.uid(),
  level      text not null check (level in ('easy', 'medium', 'hard', 'expert')),
  score      integer not null check (score between 0 and 100000),
  time_s     integer not null check (time_s > 0),
  hints      integer not null default 0 check (hints >= 0),
  puzzle     text check (puzzle is null or puzzle ~ '^[0-9]{81}$'),
  created_at timestamptz not null default now()
);
create index if not exists pocket_scores_user_level on public.pocket_scores (user_id, level, score desc);

-- Each player can only see and change their own rows.
alter table public.pocket_saves  enable row level security;
alter table public.pocket_scores enable row level security;

drop policy if exists "own save" on public.pocket_saves;
create policy "own save" on public.pocket_saves
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own scores read" on public.pocket_scores;
create policy "own scores read" on public.pocket_scores
  for select using (auth.uid() = user_id);

drop policy if exists "own scores add" on public.pocket_scores;
create policy "own scores add" on public.pocket_scores
  for insert with check (auth.uid() = user_id);

-- Safe to run again on a project where the tables already exist: add the size limit to an existing pocket_saves.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pocket_saves_game_size') then
    alter table public.pocket_saves add constraint pocket_saves_game_size check (pg_column_size(game) < 16384);
  end if;
end $$;
