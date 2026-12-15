package httpapi

import (
	"bytes"
	"encoding/json"
)

const maxPlanBytes = 64 << 10

type planExercise struct {
	ExerciseID   string `json:"exerciseId"`
	Prescription string `json:"prescription"`
	MainLift     bool   `json:"mainLift"`
}

type planWorkout struct {
	ID        string         `json:"id"`
	Name      string         `json:"name"`
	Exercises []planExercise `json:"exercises"`
}

type planWeek struct {
	TopSet  string `json:"topSet"`
	BackOff string `json:"backOff"`
	Focus   string `json:"focus"`
}

type programPlan struct {
	Notes       string        `json:"notes"`
	Progression []planWeek    `json:"progression"`
	Workouts    []planWorkout `json:"workouts"`
	Schedule    [][]string    `json:"schedule"`
}

func parsePlan(raw json.RawMessage, weeks, daysPerWeek int16) (json.RawMessage, error) {
	plan, err := decodePlan(raw)
	if err != nil {
		return nil, err
	}
	return encodePlan(plan, weeks, daysPerWeek)
}

func decodePlan(raw json.RawMessage) (programPlan, error) {
	var plan programPlan
	decoder := json.NewDecoder(bytes.NewReader(raw))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&plan); err != nil {
		return plan, badRequest("plan must be a JSON object with notes, progression, workouts and schedule")
	}
	return plan, nil
}

func encodePlan(plan programPlan, weeks, daysPerWeek int16) (json.RawMessage, error) {
	if plan.Workouts == nil {
		plan.Workouts = []planWorkout{}
	}
	if len(plan.Progression) == 0 {
		plan.Progression = make([]planWeek, weeks)
	}
	if err := checkPlan(plan, weeks, daysPerWeek); err != nil {
		return nil, err
	}
	var out bytes.Buffer
	encoder := json.NewEncoder(&out)
	encoder.SetEscapeHTML(false)
	if err := encoder.Encode(plan); err != nil {
		return nil, err
	}
	if out.Len() > maxPlanBytes {
		return nil, badRequest("plan is too large")
	}
	return bytes.TrimSpace(out.Bytes()), nil
}

func checkPlan(plan programPlan, weeks, daysPerWeek int16) error {
	workoutIDs := map[string]bool{"": true}
	for _, workout := range plan.Workouts {
		if workout.ID == "" || workoutIDs[workout.ID] {
			return badRequest("every workout needs its own id")
		}
		if workout.Name == "" || workout.Exercises == nil {
			return badRequest("every workout needs a name and an exercises list")
		}
		for _, exercise := range workout.Exercises {
			if exercise.ExerciseID == "" {
				return badRequest("every exercise needs an exerciseId")
			}
		}
		workoutIDs[workout.ID] = true
	}
	if len(plan.Progression) != int(weeks) {
		return badRequest("progression needs one row per week")
	}
	if len(plan.Schedule) != int(weeks) {
		return badRequest("schedule needs one row per week")
	}
	for _, row := range plan.Schedule {
		if len(row) != int(daysPerWeek) {
			return badRequest("each schedule row needs one entry per day")
		}
		for _, workoutID := range row {
			if !workoutIDs[workoutID] {
				return badRequest("schedule names a workout that isn't in the plan")
			}
		}
	}
	return nil
}

func fitPlan(plan programPlan, weeks, daysPerWeek int16) programPlan {
	workoutIDs := map[string]bool{}
	for _, workout := range plan.Workouts {
		workoutIDs[workout.ID] = true
	}
	plan.Progression = resized(plan.Progression, int(weeks))
	plan.Schedule = resized(plan.Schedule, int(weeks))
	for week, row := range plan.Schedule {
		row = resized(row, int(daysPerWeek))
		for day, workoutID := range row {
			if !workoutIDs[workoutID] {
				row[day] = ""
			}
		}
		plan.Schedule[week] = row
	}
	return plan
}

func resized[T any](items []T, length int) []T {
	out := make([]T, length)
	copy(out, items)
	return out
}
