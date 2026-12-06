package httpapi

import (
	"context"
	"net/http"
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
	program := db.Program{ID: uuid.New(), UserID: arg.UserID, Name: arg.Name, Weeks: arg.Weeks, DaysPerWeek: arg.DaysPerWeek}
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
			f.programs[i].Name, f.programs[i].Weeks, f.programs[i].DaysPerWeek = arg.Name, arg.Weeks, arg.DaysPerWeek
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
		{"valid", `{"name":" 6-week powerbuilding ","weeks":6,"daysPerWeek":3}`, http.StatusCreated},
		{"blank name", `{"name":"  ","weeks":6,"daysPerWeek":3}`, http.StatusBadRequest},
		{"zero weeks", `{"name":"PPL","weeks":0,"daysPerWeek":3}`, http.StatusBadRequest},
		{"53 weeks", `{"name":"PPL","weeks":53,"daysPerWeek":3}`, http.StatusBadRequest},
		{"8 days", `{"name":"PPL","weeks":6,"daysPerWeek":8}`, http.StatusBadRequest},
		{"unknown field", `{"name":"PPL","weeks":6,"daysPerWeek":3,"active":true}`, http.StatusBadRequest},
	}
	for _, c := range cases {
		h := NewHandler(&fakeQueries{}, fakeAuth{allow: true}, nil)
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
	body := `{"name":"PPL","weeks":6,"daysPerWeek":3}`

	h := NewHandler(&fakeQueries{programs: []db.Program{own, other}}, fakeAuth{allow: true}, nil)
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
		{"fewer weeks than tagged", `{"name":"Powerbuilding","weeks":4,"daysPerWeek":3}`, http.StatusConflict},
		{"fewer days than tagged", `{"name":"Powerbuilding","weeks":6,"daysPerWeek":2}`, http.StatusConflict},
		{"still fits every tag", `{"name":"Powerbuilding","weeks":5,"daysPerWeek":3}`, http.StatusOK},
	}
	for _, c := range cases {
		h := NewHandler(&fakeQueries{programs: []db.Program{program}, sessions: []db.WorkoutSession{tagged}}, fakeAuth{allow: true}, nil)
		if rec := request(t, h, http.MethodPatch, path, c.body); rec.Code != c.want {
			t.Errorf("%s: %d %s", c.name, rec.Code, rec.Body)
		}
	}
}
