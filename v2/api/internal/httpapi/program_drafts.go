package httpapi

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strings"

	"github.com/jamesschuler/swol/v2/api/internal/auth"
	"github.com/jamesschuler/swol/v2/api/internal/programai"
)

type ProgramDrafter interface {
	Draft(ctx context.Context, req programai.Request) (programai.Draft, error)
}

var (
	errDraftingOff   = apiError{status: http.StatusServiceUnavailable, message: "program drafting is turned off"}
	errDraftDeclined = apiError{status: http.StatusUnprocessableEntity, message: "Claude declined that request; try rewording it"}
	errDraftMisfit   = apiError{status: http.StatusBadGateway, message: "Claude's draft didn't fit the program format; try again"}
)

func (s *Server) draftProgram(w http.ResponseWriter, r *http.Request) error {
	if s.drafter == nil {
		return errDraftingOff
	}
	var body struct {
		Instruction string       `json:"instruction"`
		Current     *programBody `json:"current"`
	}
	if err := decodeJSON(r, &body); err != nil {
		return err
	}
	body.Instruction = strings.TrimSpace(body.Instruction)
	if body.Instruction == "" || tooLong(body.Instruction, 2000) {
		return badRequest("instruction must be 1-2000 characters")
	}
	if body.Current != nil {
		if err := validateProgram(body.Current); err != nil {
			return err
		}
	}

	user := auth.FromContext(r.Context())
	exercises, err := s.queries.ListExercises(r.Context(), user.ID)
	if err != nil {
		return err
	}
	var current *programai.Program
	if body.Current != nil {
		current = &programai.Program{Name: body.Current.Name, Weeks: body.Current.Weeks, DaysPerWeek: body.Current.DaysPerWeek, Plan: body.Current.Plan}
	}
	var pickable []programai.Exercise
	for _, exercise := range exercises {
		if !exercise.Hidden {
			pickable = append(pickable, programai.Exercise{ID: exercise.ID.String(), Name: exercise.Name})
		}
	}
	if len(pickable) == 0 {
		return badRequest("add an exercise before drafting a program")
	}

	draft, err := s.drafter.Draft(r.Context(), programai.Request{Instruction: body.Instruction, Current: current, Exercises: pickable})
	if errors.Is(err, programai.ErrDeclined) {
		return errDraftDeclined
	}
	if err != nil {
		return err
	}
	program, err := fittedDraft(draft)
	if err != nil {
		slog.Warn("claude draft failed validation", "err", err)
		return errDraftMisfit
	}
	writeJSON(w, http.StatusOK, programDraft{programBody: program, Summary: draft.Summary})
	return nil
}

type programDraft struct {
	programBody
	Summary string `json:"summary"`
}

func fittedDraft(draft programai.Draft) (programBody, error) {
	program := programBody{Name: draft.Name, Weeks: draft.Weeks, DaysPerWeek: draft.DaysPerWeek}
	if err := validateProgramSize(&program); err != nil {
		return program, err
	}
	plan, err := decodePlan(draft.Plan)
	if err != nil {
		return program, err
	}
	program.Plan, err = encodePlan(fitPlan(plan, program.Weeks, program.DaysPerWeek), program.Weeks, program.DaysPerWeek)
	return program, err
}
