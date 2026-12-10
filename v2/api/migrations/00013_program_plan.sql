-- +goose Up
alter table swol.training_programs
  add column plan jsonb not null default '{}'::jsonb;

-- +goose Down
alter table swol.training_programs
  drop column plan;
