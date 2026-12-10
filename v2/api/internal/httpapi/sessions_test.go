package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jamesschuler/swol/v2/api/internal/db"
)

func (f *fakeQueries) find(id, userID uuid.UUID, statuses ...db.SessionStatus) (*db.WorkoutSession, error) {
	for i := range f.sessions {
		session := &f.sessions[i]
		if session.ID != id || session.UserID != userID {
			continue
		}
		for _, status := range statuses {
			if session.Status == status {
				return session, nil
			}
		}
	}
	return nil, pgx.ErrNoRows
}

func (f *fakeQueries) StartSession(_ context.Context, userID uuid.UUID) (db.WorkoutSession, error) {
	if _, err := f.GetOpenSession(context.Background(), userID); err == nil {
		return db.WorkoutSession{}, &pgconn.PgError{Code: "23505"}
	}
	session := db.WorkoutSession{ID: uuid.New(), UserID: userID, Status: db.SessionStatusActive, StartedAt: time.Now()}
	f.sessions = append(f.sessions, session)
	return session, nil
}

func (f *fakeQueries) CheckIn(_ context.Context, arg db.CheckInParams) (db.WorkoutSession, error) {
	if f.programDeleted {
		return db.WorkoutSession{}, &pgconn.PgError{Code: "23503"}
	}
	loc, err := time.LoadLocation(arg.TimeZone)
	if err != nil {
		return db.WorkoutSession{}, &pgconn.PgError{Code: "22023"}
	}
	day := arg.CheckedInAt.In(loc).Format(time.DateOnly)
	for _, existing := range f.sessions {
		if existing.UserID == arg.UserID && existing.Status == db.SessionStatusCompleted && existing.StartedAt.In(loc).Format(time.DateOnly) == day {
			return db.WorkoutSession{}, pgx.ErrNoRows
		}
	}
	for _, legacy := range f.legacyCheckIns {
		if legacy.CheckedInAt.In(loc).Format(time.DateOnly) == day {
			return db.WorkoutSession{}, pgx.ErrNoRows
		}
	}
	session := db.WorkoutSession{ID: uuid.New(), UserID: arg.UserID, Kind: db.SessionKindCheckIn, Status: db.SessionStatusCompleted, StartedAt: arg.CheckedInAt, EndedAt: &arg.CheckedInAt, ProgramID: arg.ProgramID, ProgramWeek: arg.ProgramWeek, ProgramDay: arg.ProgramDay}
	f.sessions = append(f.sessions, session)
	return session, nil
}

func (f *fakeQueries) SetSessionProgramDay(_ context.Context, arg db.SetSessionProgramDayParams) (db.WorkoutSession, error) {
	for i, session := range f.sessions {
		if session.ID == arg.ID && session.UserID == arg.UserID {
			f.sessions[i].ProgramID = arg.ProgramID
			f.sessions[i].ProgramWeek = arg.ProgramWeek
			f.sessions[i].ProgramDay = arg.ProgramDay
			return f.sessions[i], nil
		}
	}
	return db.WorkoutSession{}, pgx.ErrNoRows
}

func (f *fakeQueries) GetOpenSession(_ context.Context, userID uuid.UUID) (db.WorkoutSession, error) {
	for _, session := range f.sessions {
		if session.UserID == userID && session.Status != db.SessionStatusCompleted {
			return session, nil
		}
	}
	return db.WorkoutSession{}, pgx.ErrNoRows
}

func (f *fakeQueries) GetSession(_ context.Context, arg db.GetSessionParams) (db.WorkoutSession, error) {
	session, err := f.find(arg.ID, arg.UserID, db.SessionStatusActive, db.SessionStatusPaused, db.SessionStatusCompleted)
	if err != nil {
		return db.WorkoutSession{}, err
	}
	return *session, nil
}

func (f *fakeQueries) ListSessions(_ context.Context, userID uuid.UUID) ([]db.WorkoutSession, error) {
	sessions := []db.WorkoutSession{}
	for _, session := range f.sessions {
		if session.UserID == userID {
			sessions = append(sessions, session)
		}
	}
	return sessions, nil
}

func (f *fakeQueries) setStatus(id, userID uuid.UUID, to db.SessionStatus, from ...db.SessionStatus) (db.WorkoutSession, error) {
	session, err := f.find(id, userID, from...)
	if err != nil {
		return db.WorkoutSession{}, err
	}
	session.Status = to
	return *session, nil
}

func (f *fakeQueries) PauseSession(_ context.Context, arg db.PauseSessionParams) (db.WorkoutSession, error) {
	return f.setStatus(arg.ID, arg.UserID, db.SessionStatusPaused, db.SessionStatusActive)
}

func (f *fakeQueries) ResumeSession(_ context.Context, arg db.ResumeSessionParams) (db.WorkoutSession, error) {
	return f.setStatus(arg.ID, arg.UserID, db.SessionStatusActive, db.SessionStatusPaused)
}

func (f *fakeQueries) EndSession(_ context.Context, arg db.EndSessionParams) (db.WorkoutSession, error) {
	return f.setStatus(arg.ID, arg.UserID, db.SessionStatusCompleted, db.SessionStatusActive, db.SessionStatusPaused)
}

func (f *fakeQueries) DeleteSession(_ context.Context, arg db.DeleteSessionParams) (int64, error) {
	for i, session := range f.sessions {
		if session.ID == arg.ID && session.UserID == arg.UserID {
			f.sessions = append(f.sessions[:i], f.sessions[i+1:]...)
			return 1, nil
		}
	}
	return 0, nil
}

func (f *fakeQueries) UpdateSessionNotes(_ context.Context, arg db.UpdateSessionNotesParams) (db.WorkoutSession, error) {
	session, err := f.find(arg.ID, arg.UserID, db.SessionStatusActive, db.SessionStatusPaused, db.SessionStatusCompleted)
	if err != nil {
		return db.WorkoutSession{}, err
	}
	session.Notes = arg.Notes
	return *session, nil
}

func decode[T any](t *testing.T, body string) T {
	t.Helper()
	var v T
	if err := json.Unmarshal([]byte(body), &v); err != nil {
		t.Fatalf("decode %q: %v", body, err)
	}
	return v
}

func TestSessionLifecycle(t *testing.T) {
	h := NewHandler(&fakeQueries{}, fakeAuth{allow: true}, nil, nil)

	if rec := request(t, h, http.MethodGet, "/api/v1/sessions/current", ""); rec.Code != http.StatusOK || strings.TrimSpace(rec.Body.String()) != "null" {
		t.Fatalf("no current: %d %s", rec.Code, rec.Body)
	}

	rec := request(t, h, http.MethodPost, "/api/v1/sessions", "")
	if rec.Code != http.StatusCreated {
		t.Fatalf("start: %d %s", rec.Code, rec.Body)
	}
	session := decode[db.WorkoutSession](t, rec.Body.String())
	path := "/api/v1/sessions/" + session.ID.String()

	steps := []struct {
		method, path string
		want         int
		status       db.SessionStatus
	}{
		{http.MethodPost, "/api/v1/sessions", http.StatusConflict, ""},
		{http.MethodGet, "/api/v1/sessions/current", http.StatusOK, db.SessionStatusActive},
		{http.MethodPost, path + "/resume", http.StatusConflict, ""},
		{http.MethodPost, path + "/pause", http.StatusOK, db.SessionStatusPaused},
		{http.MethodPost, path + "/pause", http.StatusConflict, ""},
		{http.MethodPost, path + "/resume", http.StatusOK, db.SessionStatusActive},
		{http.MethodPost, path + "/end", http.StatusOK, db.SessionStatusCompleted},
		{http.MethodPost, path + "/end", http.StatusConflict, ""},
	}
	for _, step := range steps {
		rec := request(t, h, step.method, step.path, "")
		if rec.Code != step.want {
			t.Fatalf("%s %s: %d %s", step.method, step.path, rec.Code, rec.Body)
		}
		if step.status != "" && decode[db.WorkoutSession](t, rec.Body.String()).Status != step.status {
			t.Fatalf("%s %s: status %s", step.method, step.path, rec.Body)
		}
	}

	if rec := request(t, h, http.MethodGet, "/api/v1/sessions/current", ""); strings.TrimSpace(rec.Body.String()) != "null" {
		t.Fatalf("current after end: %s", rec.Body)
	}
	if rec := request(t, h, http.MethodGet, "/api/v1/sessions", ""); len(decode[[]db.WorkoutSession](t, rec.Body.String())) != 1 {
		t.Fatalf("list: %s", rec.Body)
	}
	if rec := request(t, h, http.MethodPost, "/api/v1/sessions", ""); rec.Code != http.StatusCreated {
		t.Fatalf("start after end: %d", rec.Code)
	}
}

func TestCheckIn(t *testing.T) {
	h := NewHandler(&fakeQueries{}, fakeAuth{allow: true}, nil, nil)
	future := time.Now().Add(time.Hour).Format(time.RFC3339)
	past := time.Date(2026, 9, 1, 12, 0, 0, 0, time.UTC)
	body := func(at string) string {
		return `{"checkedInAt":"` + at + `","timeZone":"America/Chicago"}`
	}

	cases := []struct {
		name, body string
		want       int
	}{
		{"now", `{"timeZone":"America/Chicago"}`, http.StatusCreated},
		{"backdated", body(past.Format(time.RFC3339)), http.StatusCreated},
		{"future", body(future), http.StatusBadRequest},
		{"not a time", body("yesterday"), http.StatusBadRequest},
		{"no time zone", `{}`, http.StatusBadRequest},
		{"unknown time zone", `{"timeZone":"Mars/Olympus"}`, http.StatusBadRequest},
	}
	for _, c := range cases {
		rec := request(t, h, http.MethodPost, "/api/v1/sessions/check-in", c.body)
		if rec.Code != c.want {
			t.Fatalf("%s: %d %s", c.name, rec.Code, rec.Body)
		}
		if c.want != http.StatusCreated {
			continue
		}
		session := decode[db.WorkoutSession](t, rec.Body.String())
		if session.Kind != db.SessionKindCheckIn || session.Status != db.SessionStatusCompleted {
			t.Fatalf("%s: %+v", c.name, session)
		}
		if c.name == "backdated" && !session.StartedAt.Equal(past) {
			t.Fatalf("backdated started at %s", session.StartedAt)
		}
	}

	if rec := request(t, h, http.MethodPost, "/api/v1/sessions", ""); rec.Code != http.StatusCreated {
		t.Fatalf("check-ins should not block starting a workout: %d", rec.Code)
	}
}

func TestCheckInOncePerLocalDay(t *testing.T) {
	morning := time.Date(2026, 9, 1, 13, 0, 0, 0, time.UTC)
	body := func(at time.Time) string {
		return `{"checkedInAt":"` + at.Format(time.RFC3339) + `","timeZone":"America/Chicago"}`
	}
	cases := []struct {
		name     string
		sessions []db.WorkoutSession
		legacy   []db.ListLegacyCheckInsRow
		at       time.Time
		want     int
	}{
		{"second check-in that day", []db.WorkoutSession{{UserID: testUser.ID, Kind: db.SessionKindCheckIn, Status: db.SessionStatusCompleted, StartedAt: morning}}, nil, morning.Add(6 * time.Hour), http.StatusConflict},
		{"day with a finished workout", []db.WorkoutSession{{UserID: testUser.ID, Kind: db.SessionKindWorkout, Status: db.SessionStatusCompleted, StartedAt: morning}}, nil, morning.Add(6 * time.Hour), http.StatusConflict},
		{"day with a v1 check-in", nil, []db.ListLegacyCheckInsRow{{ID: 1, CheckedInAt: morning}}, morning.Add(6 * time.Hour), http.StatusConflict},
		{"workout still in progress", []db.WorkoutSession{{UserID: testUser.ID, Kind: db.SessionKindWorkout, Status: db.SessionStatusActive, StartedAt: morning}}, nil, morning.Add(time.Hour), http.StatusCreated},
		{"same UTC day, earlier local day", []db.WorkoutSession{{UserID: testUser.ID, Kind: db.SessionKindCheckIn, Status: db.SessionStatusCompleted, StartedAt: time.Date(2026, 9, 1, 4, 0, 0, 0, time.UTC)}}, nil, morning, http.StatusCreated},
		{"someone else's visit", []db.WorkoutSession{{UserID: uuid.New(), Kind: db.SessionKindCheckIn, Status: db.SessionStatusCompleted, StartedAt: morning}}, nil, morning, http.StatusCreated},
	}
	for _, c := range cases {
		h := NewHandler(&fakeQueries{sessions: c.sessions, legacyCheckIns: c.legacy}, fakeAuth{allow: true}, nil, nil)
		if rec := request(t, h, http.MethodPost, "/api/v1/sessions/check-in", body(c.at)); rec.Code != c.want {
			t.Errorf("%s: %d %s", c.name, rec.Code, rec.Body)
		}
	}
}

func TestSessionNotFound(t *testing.T) {
	other := db.WorkoutSession{ID: uuid.New(), UserID: uuid.New(), Status: db.SessionStatusActive}
	h := NewHandler(&fakeQueries{sessions: []db.WorkoutSession{other}}, fakeAuth{allow: true}, nil, nil)
	path := "/api/v1/sessions/" + other.ID.String()

	cases := []struct{ method, path, body string }{
		{http.MethodGet, path, ""},
		{http.MethodPost, path + "/pause", ""},
		{http.MethodPost, path + "/end", ""},
		{http.MethodDelete, path, ""},
		{http.MethodPatch, path, `{"notes":"hi"}`},
		{http.MethodGet, "/api/v1/sessions/not-a-uuid", ""},
	}
	for _, c := range cases {
		if rec := request(t, h, c.method, c.path, c.body); rec.Code != http.StatusNotFound {
			t.Errorf("%s %s: %d", c.method, c.path, rec.Code)
		}
	}
}

func TestUpdateSessionNotes(t *testing.T) {
	session := db.WorkoutSession{ID: uuid.New(), UserID: testUser.ID, Status: db.SessionStatusActive}
	h := NewHandler(&fakeQueries{sessions: []db.WorkoutSession{session}}, fakeAuth{allow: true}, nil, nil)
	path := "/api/v1/sessions/" + session.ID.String()

	if rec := request(t, h, http.MethodPatch, path, `{"notes":"`+strings.Repeat("a", 5001)+`"}`); rec.Code != http.StatusBadRequest {
		t.Fatalf("too long status = %d", rec.Code)
	}

	rec := request(t, h, http.MethodPatch, path, `{"notes":"  squats felt heavy\nbench PR  "}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("update: %d %s", rec.Code, rec.Body)
	}
	if notes := decode[db.WorkoutSession](t, rec.Body.String()).Notes; notes == nil || *notes != "squats felt heavy\nbench PR" {
		t.Fatalf("notes = %v", notes)
	}
	if notes := decode[db.WorkoutSession](t, request(t, h, http.MethodGet, path, "").Body.String()).Notes; notes == nil {
		t.Fatal("notes missing from get")
	}

	rec = request(t, h, http.MethodPatch, path, `{"notes":"   "}`)
	if notes := decode[db.WorkoutSession](t, rec.Body.String()).Notes; rec.Code != http.StatusOK || notes != nil {
		t.Fatalf("clear: %d %v", rec.Code, notes)
	}
}

func TestDeleteSession(t *testing.T) {
	session := db.WorkoutSession{ID: uuid.New(), UserID: testUser.ID, Status: db.SessionStatusCompleted}
	q := &fakeQueries{sessions: []db.WorkoutSession{session}}
	h := NewHandler(q, fakeAuth{allow: true}, nil, nil)
	path := "/api/v1/sessions/" + session.ID.String()

	if rec := request(t, h, http.MethodDelete, path, ""); rec.Code != http.StatusNoContent || len(q.sessions) != 0 {
		t.Fatalf("delete: %d", rec.Code)
	}
	if rec := request(t, h, http.MethodDelete, path, ""); rec.Code != http.StatusNotFound {
		t.Fatalf("delete again: %d", rec.Code)
	}
}

var testProgram = db.Program{ID: uuid.MustParse("22222222-2222-4222-8222-222222222222"), UserID: testUser.ID, Name: "Powerbuilding", Weeks: 6, DaysPerWeek: 3}

func programTag(programID uuid.UUID, week, day string) string {
	return `,"programId":"` + programID.String() + `","programWeek":` + week + `,"programDay":` + day
}

func TestCheckInProgramDay(t *testing.T) {
	otherProgram := db.Program{ID: uuid.New(), UserID: uuid.New(), Name: "Theirs", Weeks: 6, DaysPerWeek: 3}
	cases := []struct {
		name, tag string
		want      int
	}{
		{"tagged", programTag(testProgram.ID, "2", "3"), http.StatusCreated},
		{"untagged", ``, http.StatusCreated},
		{"last week and day", programTag(testProgram.ID, "6", "3"), http.StatusCreated},
		{"week past the program", programTag(testProgram.ID, "7", "1"), http.StatusBadRequest},
		{"day past the program", programTag(testProgram.ID, "1", "4"), http.StatusBadRequest},
		{"week zero", programTag(testProgram.ID, "0", "1"), http.StatusBadRequest},
		{"week and day without a program", `,"programWeek":2,"programDay":2`, http.StatusBadRequest},
		{"program without a day", `,"programId":"` + testProgram.ID.String() + `","programWeek":2`, http.StatusBadRequest},
		{"someone else's program", programTag(otherProgram.ID, "1", "1"), http.StatusBadRequest},
		{"unknown program", programTag(uuid.New(), "1", "1"), http.StatusBadRequest},
	}
	t.Run("program deleted before the insert", func(t *testing.T) {
		h := NewHandler(&fakeQueries{programs: []db.Program{testProgram}, programDeleted: true}, fakeAuth{allow: true}, nil, nil)
		rec := request(t, h, http.MethodPost, "/api/v1/sessions/check-in", `{"timeZone":"America/Chicago"`+programTag(testProgram.ID, "1", "1")+`}`)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("%d %s", rec.Code, rec.Body)
		}
	})
	for _, c := range cases {
		h := NewHandler(&fakeQueries{programs: []db.Program{testProgram, otherProgram}}, fakeAuth{allow: true}, nil, nil)
		rec := request(t, h, http.MethodPost, "/api/v1/sessions/check-in", `{"timeZone":"America/Chicago"`+c.tag+`}`)
		if rec.Code != c.want {
			t.Errorf("%s: %d %s", c.name, rec.Code, rec.Body)
			continue
		}
		if c.name != "tagged" {
			continue
		}
		session := decode[db.WorkoutSession](t, rec.Body.String())
		if session.ProgramID == nil || *session.ProgramID != testProgram.ID || *session.ProgramWeek != 2 || *session.ProgramDay != 3 {
			t.Errorf("tagged: program %v week %v day %v", session.ProgramID, session.ProgramWeek, session.ProgramDay)
		}
	}
}

func TestSetSessionProgramDay(t *testing.T) {
	week, day := int16(1), int16(3)
	own := db.WorkoutSession{ID: uuid.New(), UserID: testUser.ID, Kind: db.SessionKindCheckIn, Status: db.SessionStatusCompleted, ProgramID: &testProgram.ID, ProgramWeek: &week, ProgramDay: &day}
	other := db.WorkoutSession{ID: uuid.New(), UserID: uuid.New(), Kind: db.SessionKindCheckIn, Status: db.SessionStatusCompleted}
	path := func(id uuid.UUID) string { return "/api/v1/sessions/" + id.String() + "/program-day" }
	tag := `{` + programTag(testProgram.ID, "2", "2")[1:] + `}`

	cases := []struct {
		name, body string
		id         uuid.UUID
		want       int
		wantWeek   *int16
	}{
		{"set", tag, own.ID, http.StatusOK, new(int16(2))},
		{"clear", `{"programId":null,"programWeek":null,"programDay":null}`, own.ID, http.StatusOK, nil},
		{"half set", `{"programId":"` + testProgram.ID.String() + `","programWeek":2,"programDay":null}`, own.ID, http.StatusBadRequest, nil},
		{"out of range", `{` + programTag(testProgram.ID, "1", "5")[1:] + `}`, own.ID, http.StatusBadRequest, nil},
		{"someone else's session", tag, other.ID, http.StatusNotFound, nil},
		{"unknown session", tag, uuid.New(), http.StatusNotFound, nil},
	}
	for _, c := range cases {
		h := NewHandler(&fakeQueries{sessions: []db.WorkoutSession{own, other}, programs: []db.Program{testProgram}}, fakeAuth{allow: true}, nil, nil)
		rec := request(t, h, http.MethodPost, path(c.id), c.body)
		if rec.Code != c.want {
			t.Errorf("%s: %d %s", c.name, rec.Code, rec.Body)
			continue
		}
		if c.want != http.StatusOK {
			continue
		}
		saved := decode[db.WorkoutSession](t, rec.Body.String())
		if (saved.ProgramWeek == nil) != (c.wantWeek == nil) || (c.wantWeek != nil && *saved.ProgramWeek != *c.wantWeek) {
			t.Errorf("%s: week = %v", c.name, saved.ProgramWeek)
		}
		if (saved.ProgramID == nil) != (c.wantWeek == nil) {
			t.Errorf("%s: program = %v", c.name, saved.ProgramID)
		}
	}
}
