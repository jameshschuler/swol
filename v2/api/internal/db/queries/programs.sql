-- name: ListPrograms :many
select * from swol.training_programs
where user_id = $1
order by created_at desc;

-- name: GetProgram :one
select * from swol.training_programs
where id = $1 and user_id = $2;

-- name: CreateProgram :one
insert into swol.training_programs (user_id, name, weeks, days_per_week, plan)
values ($1, $2, $3, $4, $5)
returning *;

-- name: UpdateProgram :one
update swol.training_programs p
set name = sqlc.arg(name), weeks = sqlc.arg(weeks), days_per_week = sqlc.arg(days_per_week), plan = sqlc.arg(plan), updated_at = now()
where p.id = sqlc.arg(id) and p.user_id = sqlc.arg(user_id)
  and not exists (
    select 1 from swol.workout_sessions s
    where s.program_id = p.id
      and (s.program_week > sqlc.arg(weeks) or s.program_day > sqlc.arg(days_per_week))
  )
returning p.*;

-- name: DeleteProgram :execrows
delete from swol.training_programs
where id = $1 and user_id = $2;
