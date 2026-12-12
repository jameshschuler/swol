-- +goose Up
alter table swol.workout_sessions
  add column program_week smallint check (program_week between 1 and 52),
  add column program_day smallint check (program_day between 1 and 7),
  add constraint workout_sessions_program_day_pair check ((program_week is null) = (program_day is null));

-- +goose Down
alter table swol.workout_sessions
  drop constraint workout_sessions_program_day_pair,
  drop column program_day,
  drop column program_week;
