package httpapi

import (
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
	Name        string `json:"name"`
	Weeks       int16  `json:"weeks"`
	DaysPerWeek int16  `json:"daysPerWeek"`
}

func decodeProgram(r *http.Request) (programBody, error) {
	var body programBody
	if err := decodeJSON(r, &body); err != nil {
		return body, err
	}
	body.Name = strings.TrimSpace(body.Name)
	if body.Name == "" || tooLong(body.Name, 100) {
		return body, badRequest("name must be 1-100 characters")
	}
	if body.Weeks < 1 || body.Weeks > maxProgramWeeks {
		return body, badRequest("weeks must be 1-52")
	}
	if body.DaysPerWeek < 1 || body.DaysPerWeek > maxProgramDays {
		return body, badRequest("daysPerWeek must be 1-7")
	}
	return body, nil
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
	program, err := s.queries.CreateProgram(r.Context(), db.CreateProgramParams{UserID: user.ID, Name: body.Name, Weeks: body.Weeks, DaysPerWeek: body.DaysPerWeek})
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
	program, err := s.queries.UpdateProgram(r.Context(), db.UpdateProgramParams{ID: id, UserID: user.ID, Name: body.Name, Weeks: body.Weeks, DaysPerWeek: body.DaysPerWeek})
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
