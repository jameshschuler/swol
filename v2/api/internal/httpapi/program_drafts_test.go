package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"testing"

	"github.com/google/uuid"
	"github.com/jamesschuler/swol/v2/api/internal/db"
	"github.com/jamesschuler/swol/v2/api/internal/programai"
)

type fakeDrafter struct {
	draft programai.Draft
	err   error
	got   programai.Request
}

func (f *fakeDrafter) Draft(_ context.Context, req programai.Request) (programai.Draft, error) {
	f.got = req
	return f.draft, f.err
}

func TestDraftProgram(t *testing.T) {
	squat := db.Exercise{ID: uuid.New(), Name: "Squat"}
	hiddenBench := db.Exercise{ID: uuid.New(), Name: "Bench Press"}
	valid := programai.Draft{
		Program: programai.Program{Name: "Powerbuilding", Weeks: 2, DaysPerWeek: 1, Plan: json.RawMessage(`{"workouts":[{"id":"a","name":"Squat day","exercises":[{"exerciseId":"e1","prescription":"5 × 5","mainLift":true}]}],"schedule":[["a"],["a"]]}`)},
		Summary: "Two weeks of squats.",
	}
	short := valid
	short.Plan = json.RawMessage(`{"workouts":[{"id":"a","name":"Squat day","exercises":[]}],"schedule":[["a","b"]]}`)
	misfit := valid
	misfit.Plan = json.RawMessage(`{"workouts":[{"id":"a","exercises":[]}],"schedule":[["a"],["a"]]}`)
	current := `,"current":` + programJSON(`"PPL"`, 2, 2)

	cases := []struct {
		name, body string
		drafter    *fakeDrafter
		exercises  []db.Exercise
		want       int
	}{
		{"new program", `{"instruction":"2 weeks of squats"}`, &fakeDrafter{draft: valid}, []db.Exercise{squat, hiddenBench}, http.StatusOK},
		{"revision", `{"instruction":"add a deload"` + current + `}`, &fakeDrafter{draft: valid}, []db.Exercise{squat}, http.StatusOK},
		{"blank instruction", `{"instruction":"  "}`, &fakeDrafter{draft: valid}, []db.Exercise{squat}, http.StatusBadRequest},
		{"invalid current program", `{"instruction":"add a deload","current":` + programJSON(`""`, 2, 2) + `}`, &fakeDrafter{draft: valid}, []db.Exercise{squat}, http.StatusBadRequest},
		{"no exercises", `{"instruction":"2 weeks of squats"}`, &fakeDrafter{draft: valid}, []db.Exercise{hiddenBench}, http.StatusBadRequest},
		{"claude declines", `{"instruction":"2 weeks of squats"}`, &fakeDrafter{err: programai.ErrDeclined}, []db.Exercise{squat}, http.StatusUnprocessableEntity},
		{"claude fails", `{"instruction":"2 weeks of squats"}`, &fakeDrafter{err: errors.New("overloaded")}, []db.Exercise{squat}, http.StatusInternalServerError},
		{"short schedule gets fitted", `{"instruction":"2 weeks of squats"}`, &fakeDrafter{draft: short}, []db.Exercise{squat}, http.StatusOK},
		{"unnamed workout", `{"instruction":"2 weeks of squats"}`, &fakeDrafter{draft: misfit}, []db.Exercise{squat}, http.StatusBadGateway},
	}
	for _, c := range cases {
		queries := &fakeQueries{exercises: c.exercises, hidden: []uuid.UUID{hiddenBench.ID}}
		h := NewHandler(queries, fakeAuth{allow: true}, c.drafter, nil)
		rec := request(t, h, http.MethodPost, "/api/v1/programs/draft", c.body)
		if rec.Code != c.want {
			t.Errorf("%s: %d %s", c.name, rec.Code, rec.Body)
			continue
		}
		if c.want != http.StatusOK {
			continue
		}
		if got := c.drafter.got.Exercises; len(got) != 1 || got[0].ID != squat.ID.String() {
			t.Errorf("%s: sent exercises %v, want only the visible squat", c.name, got)
		}
		if (c.drafter.got.Current != nil) != (c.name == "revision") {
			t.Errorf("%s: current = %v", c.name, c.drafter.got.Current)
		}
		if decode[programai.Draft](t, rec.Body.String()).Summary != valid.Summary {
			t.Errorf("%s: body %s", c.name, rec.Body)
		}
	}
}

func TestDraftProgramWithoutDrafter(t *testing.T) {
	h := NewHandler(&fakeQueries{}, fakeAuth{allow: true}, nil, nil)
	if rec := request(t, h, http.MethodPost, "/api/v1/programs/draft", `{"instruction":"2 weeks of squats"}`); rec.Code != http.StatusServiceUnavailable {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
}

func TestMeReportsProgramDrafting(t *testing.T) {
	cases := []struct {
		name    string
		drafter ProgramDrafter
		want    bool
	}{
		{"on", &fakeDrafter{}, true},
		{"off", nil, false},
	}
	for _, c := range cases {
		h := NewHandler(&fakeQueries{unit: db.WeightUnitLb}, fakeAuth{allow: true}, c.drafter, nil)
		rec := request(t, h, http.MethodGet, "/api/v1/me", "")
		if got := decode[meResponse](t, rec.Body.String()).Features.ProgramDrafting; got != c.want {
			t.Errorf("%s: programDrafting = %v", c.name, got)
		}
	}
}
