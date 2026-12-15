package httpapi

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"testing"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jamesschuler/swol/v2/api/internal/db"
)

func (f *fakeQueries) ListPrograms(_ context.Context, userID uuid.UUID) ([]db.Program, error) {
	programs := []db.Program{}
	for _, program := range f.programs {
		if program.UserID == userID {
			programs = append(programs, program)
		}
	}
	return programs, nil
}

func (f *fakeQueries) GetProgram(_ context.Context, arg db.GetProgramParams) (db.Program, error) {
	for _, program := range f.programs {
		if program.ID == arg.ID && program.UserID == arg.UserID {
			return program, nil
		}
	}
	return db.Program{}, pgx.ErrNoRows
}

func (f *fakeQueries) CreateProgram(_ context.Context, arg db.CreateProgramParams) (db.Program, error) {
	program := db.Program{ID: uuid.New(), UserID: arg.UserID, Name: arg.Name, Weeks: arg.Weeks, DaysPerWeek: arg.DaysPerWeek, Plan: arg.Plan}
	f.programs = append(f.programs, program)
	return program, nil
}

func (f *fakeQueries) UpdateProgram(_ context.Context, arg db.UpdateProgramParams) (db.Program, error) {
	for _, session := range f.sessions {
		if session.ProgramID != nil && *session.ProgramID == arg.ID && (*session.ProgramWeek > arg.Weeks || *session.ProgramDay > arg.DaysPerWeek) {
			return db.Program{}, pgx.ErrNoRows
		}
	}
	for i, program := range f.programs {
		if program.ID == arg.ID && program.UserID == arg.UserID {
			f.programs[i].Name, f.programs[i].Weeks, f.programs[i].DaysPerWeek, f.programs[i].Plan = arg.Name, arg.Weeks, arg.DaysPerWeek, arg.Plan
			return f.programs[i], nil
		}
	}
	return db.Program{}, pgx.ErrNoRows
}

func (f *fakeQueries) DeleteProgram(_ context.Context, arg db.DeleteProgramParams) (int64, error) {
	for i, program := range f.programs {
		if program.ID == arg.ID && program.UserID == arg.UserID {
			f.programs = append(f.programs[:i], f.programs[i+1:]...)
			return 1, nil
		}
	}
	return 0, nil
}

func TestCreateProgram(t *testing.T) {
	cases := []struct {
		name, body string
		want       int
	}{
		{"valid", programJSON(`" 6-week powerbuilding "`, 6, 3), http.StatusCreated},
		{"blank name", programJSON(`"  "`, 6, 3), http.StatusBadRequest},
		{"zero weeks", programJSON(`"PPL"`, 0, 3), http.StatusBadRequest},
		{"53 weeks", programJSON(`"PPL"`, 53, 3), http.StatusBadRequest},
		{"8 days", programJSON(`"PPL"`, 6, 8), http.StatusBadRequest},
		{"unknown field", `{"name":"PPL","weeks":6,"daysPerWeek":3,"active":true}`, http.StatusBadRequest},
	}
	for _, c := range cases {
		h := NewHandler(&fakeQueries{}, fakeAuth{allow: true}, nil, nil)
		rec := request(t, h, http.MethodPost, "/api/v1/programs", c.body)
		if rec.Code != c.want {
			t.Errorf("%s: %d %s", c.name, rec.Code, rec.Body)
			continue
		}
		if c.want == http.StatusCreated && decode[db.Program](t, rec.Body.String()).Name != "6-week powerbuilding" {
			t.Errorf("%s: name not trimmed: %s", c.name, rec.Body)
		}
	}
}

func TestUpdateAndDeleteProgram(t *testing.T) {
	own := db.Program{ID: uuid.New(), UserID: testUser.ID, Name: "PPL", Weeks: 4, DaysPerWeek: 3}
	other := db.Program{ID: uuid.New(), UserID: uuid.New(), Name: "5/3/1", Weeks: 4, DaysPerWeek: 4}
	path := func(id uuid.UUID) string { return "/api/v1/programs/" + id.String() }
	body := programJSON(`"PPL"`, 6, 3)

	h := NewHandler(&fakeQueries{programs: []db.Program{own, other}}, fakeAuth{allow: true}, nil, nil)
	if rec := request(t, h, http.MethodPatch, path(own.ID), body); rec.Code != http.StatusOK || decode[db.Program](t, rec.Body.String()).Weeks != 6 {
		t.Fatalf("update own: %d %s", rec.Code, rec.Body)
	}
	if rec := request(t, h, http.MethodPatch, path(other.ID), body); rec.Code != http.StatusNotFound {
		t.Fatalf("update someone else's: %d", rec.Code)
	}
	if rec := request(t, h, http.MethodGet, "/api/v1/programs", ""); len(decode[[]db.Program](t, rec.Body.String())) != 1 {
		t.Fatalf("list: %s", rec.Body)
	}
	if rec := request(t, h, http.MethodDelete, path(other.ID), ""); rec.Code != http.StatusNotFound {
		t.Fatalf("delete someone else's: %d", rec.Code)
	}
	if rec := request(t, h, http.MethodDelete, path(own.ID), ""); rec.Code != http.StatusNoContent {
		t.Fatalf("delete own: %d", rec.Code)
	}
	if rec := request(t, h, http.MethodDelete, path(own.ID), ""); rec.Code != http.StatusNotFound {
		t.Fatalf("delete again: %d", rec.Code)
	}
}

func TestShrinkProgramBelowTaggedVisits(t *testing.T) {
	program := db.Program{ID: uuid.New(), UserID: testUser.ID, Name: "Powerbuilding", Weeks: 6, DaysPerWeek: 3}
	week, day := int16(5), int16(3)
	tagged := db.WorkoutSession{ID: uuid.New(), UserID: testUser.ID, ProgramID: &program.ID, ProgramWeek: &week, ProgramDay: &day}
	path := "/api/v1/programs/" + program.ID.String()

	cases := []struct {
		name, body string
		want       int
	}{
		{"fewer weeks than tagged", programJSON(`"Powerbuilding"`, 4, 3), http.StatusConflict},
		{"fewer days than tagged", programJSON(`"Powerbuilding"`, 6, 2), http.StatusConflict},
		{"still fits every tag", programJSON(`"Powerbuilding"`, 5, 3), http.StatusOK},
	}
	for _, c := range cases {
		h := NewHandler(&fakeQueries{programs: []db.Program{program}, sessions: []db.WorkoutSession{tagged}}, fakeAuth{allow: true}, nil, nil)
		if rec := request(t, h, http.MethodPatch, path, c.body); rec.Code != c.want {
			t.Errorf("%s: %d %s", c.name, rec.Code, rec.Body)
		}
	}
}

func emptySchedule(weeks, daysPerWeek int) string {
	row := `[` + strings.TrimSuffix(strings.Repeat(`"",`, daysPerWeek), ",") + `]`
	return `[` + strings.TrimSuffix(strings.Repeat(row+",", weeks), ",") + `]`
}

func programJSON(name string, weeks, daysPerWeek int) string {
	return fmt.Sprintf(`{"name":%s,"weeks":%d,"daysPerWeek":%d,"plan":{"workouts":[],"schedule":%s}}`, name, weeks, daysPerWeek, emptySchedule(max(weeks, 0), max(daysPerWeek, 0)))
}

func TestParsePlan(t *testing.T) {
	workouts := `"workouts":[{"id":"a","name":"Heavy Bench","exercises":[{"exerciseId":"e1","prescription":"1 × RM","mainLift":true}]},{"id":"b","name":"Squat","exercises":[]}]`
	cases := []struct {
		name, plan string
		wantOK     bool
	}{
		{"empty schedule", `{"schedule":[["",""],["",""]]}`, true},
		{"workouts in the schedule", `{` + workouts + `,"notes":"Rest 2-3 min","schedule":[["a","b"],["b",""]]}`, true},
		{"missing", ``, false},
		{"not an object", `[1,2]`, false},
		{"null", `null`, false},
		{"too few weeks", `{"schedule":[["",""]]}`, false},
		{"too many days", `{"schedule":[["","",""],["",""]]}`, false},
		{"unknown workout", `{` + workouts + `,"schedule":[["a","c"],["",""]]}`, false},
		{"duplicate workout id", `{"workouts":[{"id":"a","name":"A","exercises":[]},{"id":"a","name":"B","exercises":[]}],"schedule":[["",""],["",""]]}`, false},
		{"unnamed workout", `{"workouts":[{"id":"a","exercises":[]}],"schedule":[["",""],["",""]]}`, false},
		{"workout without exercises", `{"workouts":[{"id":"a","name":"A"}],"schedule":[["",""],["",""]]}`, false},
		{"exercise without an id", `{"workouts":[{"id":"a","name":"A","exercises":[{"prescription":"3 × 8"}]}],"schedule":[["",""],["",""]]}`, false},
		{"blank workout id", `{"workouts":[{"id":""}],"schedule":[["",""],["",""]]}`, false},
		{"too large", `{"notes":"` + strings.Repeat("x", maxPlanBytes) + `","schedule":[["",""],["",""]]}`, false},
		{"ampersands stay one byte each", `{"notes":"` + strings.Repeat("&", maxPlanBytes/2) + `","schedule":[["",""],["",""]]}`, true},
		{"unknown key", `{"schedule":[["",""],["",""]],"active":true}`, false},
		{"progression for every week", `{"progression":[{"topSet":"10RM","backOff":"","focus":""},{"topSet":"8RM","backOff":"","focus":""}],"schedule":[["",""],["",""]]}`, true},
		{"progression for too few weeks", `{"progression":[{"topSet":"10RM","backOff":"","focus":""}],"schedule":[["",""],["",""]]}`, false},
	}
	for _, c := range cases {
		_, err := parsePlan(json.RawMessage(c.plan), 2, 2)
		if (err == nil) != c.wantOK {
			t.Errorf("%s: err = %v", c.name, err)
		}
	}
}

func TestFitPlan(t *testing.T) {
	raw, err := decodePlan(json.RawMessage(`{"workouts":[{"id":"a","name":"A","exercises":[]}],"progression":[{"topSet":"10RM"}],"schedule":[["a","gone","a"]]}`))
	if err != nil {
		t.Fatal(err)
	}
	plan := fitPlan(raw, 2, 2)
	want := [][]string{{"a", ""}, {"", ""}}
	if fmt.Sprint(plan.Schedule) != fmt.Sprint(want) {
		t.Errorf("schedule = %v, want %v", plan.Schedule, want)
	}
	if len(plan.Progression) != 2 || plan.Progression[0].TopSet != "10RM" {
		t.Errorf("progression = %+v", plan.Progression)
	}
	if _, err := encodePlan(plan, 2, 2); err != nil {
		t.Errorf("fitted plan fails validation: %v", err)
	}
	if empty, _ := encodePlan(fitPlan(programPlan{}, 1, 1), 1, 1); !strings.Contains(string(empty), `"workouts":[]`) {
		t.Errorf("empty plan = %s", empty)
	}
}

func TestSavedPlanUsesCanonicalKeys(t *testing.T) {
	h := NewHandler(&fakeQueries{}, fakeAuth{allow: true}, nil, nil)
	body := `{"name":"PPL","weeks":1,"daysPerWeek":1,"plan":{"Workouts":[{"ID":"a","Name":"Push","Exercises":[]}],"SCHEDULE":[["a"]]}}`
	rec := request(t, h, http.MethodPost, "/api/v1/programs", body)
	if rec.Code != http.StatusCreated {
		t.Fatalf("%d %s", rec.Code, rec.Body)
	}
	plan := string(decode[db.Program](t, rec.Body.String()).Plan)
	want := `{"notes":"","progression":[{"topSet":"","backOff":"","focus":""}],"workouts":[{"id":"a","name":"Push","exercises":[]}],"schedule":[["a"]]}`
	if plan != want {
		t.Errorf("saved plan = %s, want %s", plan, want)
	}
}
