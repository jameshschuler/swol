-- +goose Up
create table swol.training_programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 100),
  weeks smallint not null check (weeks between 1 and 52),
  days_per_week smallint not null check (days_per_week between 1 and 7),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index training_programs_user_idx on swol.training_programs (user_id, created_at desc);

alter table swol.training_programs enable row level security;

create policy "v2 owner access" on swol.training_programs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter table swol.workout_sessions
  add column program_id uuid references swol.training_programs (id) on delete set null,
  add constraint workout_sessions_program_has_day check (program_id is null or program_week is not null);

-- +goose Down
alter table swol.workout_sessions
  drop constraint workout_sessions_program_has_day,
  drop column program_id;

drop table swol.training_programs;
