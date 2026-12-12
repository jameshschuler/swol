package httpapi

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jamesschuler/swol/v2/api/internal/auth"
	"github.com/jamesschuler/swol/v2/api/internal/db"
)

var (
	errSessionNotFound = notFound("session not found")
	errUnknownProgram  = badRequest("unknown program")
)

type sessionTransition func(ctx context.Context, id, userID uuid.UUID) (db.WorkoutSession, error)

func (s *Server) listSessions(w http.ResponseWriter, r *http.Request) error {
	user := auth.FromContext(r.Context())
	sessions, err := s.queries.ListSessions(r.Context(), user.ID)
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, sessions)
	return nil
}

func (s *Server) startSession(w http.ResponseWriter, r *http.Request) error {
	user := auth.FromContext(r.Context())
	session, err := s.queries.StartSession(r.Context(), user.ID)
	if isUniqueViolation(err) {
		return conflict("a session is already in progress")
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusCreated, session)
	return nil
}

const invalidTimeZone = "timeZone must be an IANA time zone like America/Chicago"

type programDay struct {
	ProgramID *uuid.UUID `json:"programId"`
	Week      *int16     `json:"programWeek"`
	Day       *int16     `json:"programDay"`
}

func (s *Server) validateProgramDay(ctx context.Context, userID uuid.UUID, p programDay) error {
	if p.ProgramID == nil {
		if p.Week != nil || p.Day != nil {
			return badRequest("programWeek and programDay need a programId")
		}
		return nil
	}
	if p.Week == nil || p.Day == nil {
		return badRequest("programWeek and programDay must be set with programId")
	}
	program, err := s.queries.GetProgram(ctx, db.GetProgramParams{ID: *p.ProgramID, UserID: userID})
	if errors.Is(err, pgx.ErrNoRows) {
		return errUnknownProgram
	}
	if err != nil {
		return err
	}
	if *p.Week < 1 || *p.Week > program.Weeks || *p.Day < 1 || *p.Day > program.DaysPerWeek {
		return badRequest(fmt.Sprintf("%s runs %d weeks of %d days", program.Name, program.Weeks, program.DaysPerWeek))
	}
	return nil
}

func (s *Server) checkIn(w http.ResponseWriter, r *http.Request) error {
	var body struct {
		CheckedInAt *time.Time `json:"checkedInAt"`
		TimeZone    string     `json:"timeZone"`
		programDay
	}
	if err := decodeJSON(r, &body); err != nil {
		return err
	}
	if body.TimeZone == "" {
		return badRequest(invalidTimeZone)
	}
	checkedInAt := time.Now()
	if body.CheckedInAt != nil {
		checkedInAt = *body.CheckedInAt
	}
	if isInFuture(checkedInAt) {
		return badRequest("checkedInAt cannot be in the future")
	}

	user := auth.FromContext(r.Context())
	if err := s.validateProgramDay(r.Context(), user.ID, body.programDay); err != nil {
		return err
	}
	session, err := s.queries.CheckIn(r.Context(), db.CheckInParams{UserID: user.ID, CheckedInAt: checkedInAt, TimeZone: body.TimeZone, ProgramID: body.ProgramID, ProgramWeek: body.Week, ProgramDay: body.Day})
	if errors.Is(err, pgx.ErrNoRows) {
		return conflict("you already logged a visit on this day")
	}
	if isForeignKeyViolation(err) {
		return errUnknownProgram
	}
	if isInvalidParameter(err) {
		return badRequest(invalidTimeZone)
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusCreated, session)
	return nil
}

func (s *Server) getOpenSession(w http.ResponseWriter, r *http.Request) error {
	user := auth.FromContext(r.Context())
	session, err := s.queries.GetOpenSession(r.Context(), user.ID)
	if errors.Is(err, pgx.ErrNoRows) {
		writeJSON(w, http.StatusOK, nil)
		return nil
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, session)
	return nil
}

func (s *Server) getSession(w http.ResponseWriter, r *http.Request) error {
	id, err := pathID(r, "id")
	if err != nil {
		return err
	}
	user := auth.FromContext(r.Context())
	session, err := s.queries.GetSession(r.Context(), db.GetSessionParams{ID: id, UserID: user.ID})
	if errors.Is(err, pgx.ErrNoRows) {
		return errSessionNotFound
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, session)
	return nil
}

func (s *Server) deleteSession(w http.ResponseWriter, r *http.Request) error {
	id, err := pathID(r, "id")
	if err != nil {
		return err
	}
	user := auth.FromContext(r.Context())
	deleted, err := s.queries.DeleteSession(r.Context(), db.DeleteSessionParams{ID: id, UserID: user.ID})
	if err != nil {
		return err
	}
	if deleted == 0 {
		return errSessionNotFound
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}

func (s *Server) pauseSession(w http.ResponseWriter, r *http.Request) error {
	return s.transitionSession(w, r, "only an active session can be paused", func(ctx context.Context, id, userID uuid.UUID) (db.WorkoutSession, error) {
		return s.queries.PauseSession(ctx, db.PauseSessionParams{ID: id, UserID: userID})
	})
}

func (s *Server) resumeSession(w http.ResponseWriter, r *http.Request) error {
	return s.transitionSession(w, r, "only a paused session can be resumed", func(ctx context.Context, id, userID uuid.UUID) (db.WorkoutSession, error) {
		return s.queries.ResumeSession(ctx, db.ResumeSessionParams{ID: id, UserID: userID})
	})
}

func (s *Server) endSession(w http.ResponseWriter, r *http.Request) error {
	return s.transitionSession(w, r, "session has already ended", func(ctx context.Context, id, userID uuid.UUID) (db.WorkoutSession, error) {
		return s.queries.EndSession(ctx, db.EndSessionParams{ID: id, UserID: userID})
	})
}

func (s *Server) transitionSession(w http.ResponseWriter, r *http.Request, conflictMessage string, transition sessionTransition) error {
	id, err := pathID(r, "id")
	if err != nil {
		return err
	}
	user := auth.FromContext(r.Context())
	session, err := transition(r.Context(), id, user.ID)
	if errors.Is(err, pgx.ErrNoRows) {
		_, err = s.queries.GetSession(r.Context(), db.GetSessionParams{ID: id, UserID: user.ID})
		if errors.Is(err, pgx.ErrNoRows) {
			return errSessionNotFound
		}
		if err != nil {
			return err
		}
		return conflict(conflictMessage)
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, session)
	return nil
}

func (s *Server) updateSessionNotes(w http.ResponseWriter, r *http.Request) error {
	id, err := pathID(r, "id")
	if err != nil {
		return err
	}
	var body struct {
		Notes string `json:"notes"`
	}
	if err := decodeJSON(r, &body); err != nil {
		return err
	}
	text := strings.TrimSpace(body.Notes)
	if tooLong(text, 5000) {
		return badRequest("notes must be at most 5000 characters")
	}

	user := auth.FromContext(r.Context())
	session, err := s.queries.UpdateSessionNotes(r.Context(), db.UpdateSessionNotesParams{ID: id, UserID: user.ID, Notes: nilIfEmpty(text)})
	if errors.Is(err, pgx.ErrNoRows) {
		return errSessionNotFound
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, session)
	return nil
}

func (s *Server) setSessionProgramDay(w http.ResponseWriter, r *http.Request) error {
	id, err := pathID(r, "id")
	if err != nil {
		return err
	}
	var body programDay
	if err := decodeJSON(r, &body); err != nil {
		return err
	}

	user := auth.FromContext(r.Context())
	if err := s.validateProgramDay(r.Context(), user.ID, body); err != nil {
		return err
	}
	session, err := s.queries.SetSessionProgramDay(r.Context(), db.SetSessionProgramDayParams{ID: id, UserID: user.ID, ProgramID: body.ProgramID, ProgramWeek: body.Week, ProgramDay: body.Day})
	if errors.Is(err, pgx.ErrNoRows) {
		return errSessionNotFound
	}
	if isForeignKeyViolation(err) {
		return errUnknownProgram
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, session)
	return nil
}

func pathID(r *http.Request, key string) (uuid.UUID, error) {
	id, err := uuid.Parse(chi.URLParam(r, key))
	if err != nil {
		return uuid.Nil, notFound("not found")
	}
	return id, nil
}
