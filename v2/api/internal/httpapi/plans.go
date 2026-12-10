package httpapi

import (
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

func validatePlan(raw json.RawMessage, weeks, daysPerWeek int16) error {
	if len(raw) > maxPlanBytes {
		return badRequest("plan is too large")
	}
	var plan programPlan
	if err := json.Unmarshal(raw, &plan); err != nil {
		return badRequest("plan must be a JSON object")
	}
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

func fitPlan(raw json.RawMessage, weeks, daysPerWeek int16) (json.RawMessage, error) {
	var plan programPlan
	if err := json.Unmarshal(raw, &plan); err != nil {
		return nil, err
	}
	if plan.Workouts == nil {
		plan.Workouts = []planWorkout{}
	}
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
	return json.Marshal(plan)
}

func resized[T any](items []T, length int) []T {
	out := make([]T, length)
	copy(out, items)
	return out
}
