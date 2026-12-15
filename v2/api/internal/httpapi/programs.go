package httpapi

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jamesschuler/swol/v2/api/internal/auth"
	"github.com/jamesschuler/swol/v2/api/internal/db"
)

var errProgramNotFound = notFound("program not found")

const (
	maxProgramWeeks = 52
	maxProgramDays  = 7
)

type programBody struct {
	Name        string          `json:"name"`
	Weeks       int16           `json:"weeks"`
	DaysPerWeek int16           `json:"daysPerWeek"`
	Plan        json.RawMessage `json:"plan"`
}

func decodeProgram(r *http.Request) (programBody, error) {
	var body programBody
	if err := decodeJSON(r, &body); err != nil {
		return body, err
	}
	return body, validateProgram(&body)
}

func validateProgram(program *programBody) error {
	if err := validateProgramSize(program); err != nil {
		return err
	}
	plan, err := parsePlan(program.Plan, program.Weeks, program.DaysPerWeek)
	if err != nil {
		return err
	}
	program.Plan = plan
	return nil
}

func validateProgramSize(program *programBody) error {
	program.Name = strings.TrimSpace(program.Name)
	if program.Name == "" || tooLong(program.Name, 100) {
		return badRequest("name must be 1-100 characters")
	}
	if program.Weeks < 1 || program.Weeks > maxProgramWeeks {
		return badRequest("weeks must be 1-52")
	}
	if program.DaysPerWeek < 1 || program.DaysPerWeek > maxProgramDays {
		return badRequest("daysPerWeek must be 1-7")
	}
	return nil
}

func (s *Server) listPrograms(w http.ResponseWriter, r *http.Request) error {
	user := auth.FromContext(r.Context())
	programs, err := s.queries.ListPrograms(r.Context(), user.ID)
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, programs)
	return nil
}

func (s *Server) createProgram(w http.ResponseWriter, r *http.Request) error {
	body, err := decodeProgram(r)
	if err != nil {
		return err
	}

	user := auth.FromContext(r.Context())
	program, err := s.queries.CreateProgram(r.Context(), db.CreateProgramParams{UserID: user.ID, Name: body.Name, Weeks: body.Weeks, DaysPerWeek: body.DaysPerWeek, Plan: body.Plan})
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusCreated, program)
	return nil
}

func (s *Server) updateProgram(w http.ResponseWriter, r *http.Request) error {
	id, err := pathID(r, "id")
	if err != nil {
		return err
	}
	body, err := decodeProgram(r)
	if err != nil {
		return err
	}

	user := auth.FromContext(r.Context())
	program, err := s.queries.UpdateProgram(r.Context(), db.UpdateProgramParams{ID: id, UserID: user.ID, Name: body.Name, Weeks: body.Weeks, DaysPerWeek: body.DaysPerWeek, Plan: body.Plan})
	if errors.Is(err, pgx.ErrNoRows) {
		_, err := s.queries.GetProgram(r.Context(), db.GetProgramParams{ID: id, UserID: user.ID})
		if errors.Is(err, pgx.ErrNoRows) {
			return errProgramNotFound
		}
		if err != nil {
			return err
		}
		return conflict("some visits are tagged past that length")
	}
	if err != nil {
		return err
	}
	writeJSON(w, http.StatusOK, program)
	return nil
}

func (s *Server) deleteProgram(w http.ResponseWriter, r *http.Request) error {
	id, err := pathID(r, "id")
	if err != nil {
		return err
	}
	user := auth.FromContext(r.Context())
	deleted, err := s.queries.DeleteProgram(r.Context(), db.DeleteProgramParams{ID: id, UserID: user.ID})
	if err != nil {
		return err
	}
	if deleted == 0 {
		return errProgramNotFound
	}
	w.WriteHeader(http.StatusNoContent)
	return nil
}
