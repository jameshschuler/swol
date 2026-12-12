-- name: StartSession :one
insert into swol.workout_sessions (user_id)
values ($1)
returning *;

-- name: GetOpenSession :one
select * from swol.workout_sessions
where user_id = $1 and status <> 'completed';

-- name: GetSession :one
select * from swol.workout_sessions
where id = $1 and user_id = $2;

-- name: ListSessions :many
select * from swol.workout_sessions
where user_id = $1
order by started_at desc;

-- name: PauseSession :one
update swol.workout_sessions
set status = 'paused', paused_at = now(), updated_at = now()
where id = $1 and user_id = $2 and status = 'active'
returning *;

-- name: ResumeSession :one
update swol.workout_sessions
set status = 'active',
  paused_seconds = paused_seconds + extract(epoch from now() - paused_at)::bigint,
  paused_at = null,
  updated_at = now()
where id = $1 and user_id = $2 and status = 'paused'
returning *;

-- name: EndSession :one
update swol.workout_sessions
set status = 'completed',
  paused_seconds = paused_seconds + coalesce(extract(epoch from now() - paused_at)::bigint, 0),
  paused_at = null,
  ended_at = now(),
  updated_at = now()
where id = $1 and user_id = $2 and status <> 'completed'
returning *;

-- name: DeleteSession :execrows
delete from swol.workout_sessions
where id = $1 and user_id = $2;

-- name: UpdateSessionNotes :one
update swol.workout_sessions
set notes = $3, updated_at = now()
where id = $1 and user_id = $2
returning *;

-- name: CheckIn :one
insert into swol.workout_sessions (user_id, kind, status, started_at, ended_at, program_id, program_week, program_day)
select sqlc.arg(user_id)::uuid, 'check_in'::swol.session_kind, 'completed'::swol.session_status, sqlc.arg(checked_in_at)::timestamptz, sqlc.arg(checked_in_at)::timestamptz,
  sqlc.narg(program_id)::uuid, sqlc.narg(program_week)::smallint, sqlc.narg(program_day)::smallint
where not exists (
  select 1 from swol.workout_sessions s
  where s.user_id = sqlc.arg(user_id)::uuid
    and s.status = 'completed'
    and (s.started_at at time zone sqlc.arg(time_zone)::text)::date
      = (sqlc.arg(checked_in_at)::timestamptz at time zone sqlc.arg(time_zone)::text)::date
)
and not exists (
  select 1 from swol.gym_checkin g
  where g.user_id = sqlc.arg(user_id)::uuid
    and (g.checkin_date at time zone sqlc.arg(time_zone)::text)::date
      = (sqlc.arg(checked_in_at)::timestamptz at time zone sqlc.arg(time_zone)::text)::date
)
returning *;

-- name: SetSessionProgramDay :one
update swol.workout_sessions
set program_id = sqlc.narg(program_id)::uuid,
  program_week = sqlc.narg(program_week)::smallint,
  program_day = sqlc.narg(program_day)::smallint,
  updated_at = now()
where id = sqlc.arg(id) and user_id = sqlc.arg(user_id)
returning *;
