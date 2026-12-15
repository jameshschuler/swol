package programai

import (
	"encoding/json"
	"errors"
	"slices"
	"strings"
	"testing"

	"github.com/anthropics/anthropic-sdk-go/v2"
)

func TestUserPrompt(t *testing.T) {
	exercises := []Exercise{{ID: "e1", Name: "Squat"}}
	fresh, err := userPrompt(Request{Instruction: "6 weeks, 3 days", Exercises: exercises})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(fresh, `"name":"Squat"`) || !strings.Contains(fresh, "<request>\n6 weeks, 3 days\n</request>") {
		t.Errorf("fresh prompt missing exercises or request:\n%s", fresh)
	}
	if strings.Contains(fresh, "<current_program>") {
		t.Errorf("fresh prompt has a current program:\n%s", fresh)
	}

	current := &Program{Name: "PPL", Weeks: 1, DaysPerWeek: 1, Plan: json.RawMessage(`{"schedule":[[""]]}`)}
	revision, err := userPrompt(Request{Instruction: "add a deload", Current: current, Exercises: exercises})
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(revision, `<current_program>`) || !strings.Contains(revision, `"name":"PPL"`) {
		t.Errorf("revision prompt missing the current program:\n%s", revision)
	}
}

func TestDraftSchema(t *testing.T) {
	schema := draftSchema([]Exercise{{ID: "e1"}, {ID: "e2"}})
	raw, err := json.Marshal(schema)
	if err != nil {
		t.Fatal(err)
	}
	if again, _ := json.Marshal(draftSchema([]Exercise{{ID: "e1"}, {ID: "e2"}})); string(again) != string(raw) {
		t.Error("schema isn't stable between calls, which breaks schema caching")
	}
	if !strings.Contains(string(raw), `"enum":["e1","e2"]`) {
		t.Errorf("exercise ids aren't limited to the list: %s", raw)
	}
	if got := schema["required"]; !slices.Equal(got.([]string), []string{"daysPerWeek", "name", "plan", "summary", "weeks"}) {
		t.Errorf("required = %v", got)
	}
	if strings.Count(string(raw), `"additionalProperties":false`) != strings.Count(string(raw), `"type":"object"`) {
		t.Errorf("every object needs additionalProperties false: %s", raw)
	}
}

func TestDraftFromMessage(t *testing.T) {
	message := func(stop anthropic.BetaStopReason, text string) anthropic.BetaMessage {
		return anthropic.BetaMessage{StopReason: stop, Content: []anthropic.BetaContentBlockUnion{{Type: "thinking"}, {Type: "text", Text: text}}}
	}
	draftJSON := `{"summary":"Six weeks.","name":"Powerbuilding","weeks":6,"daysPerWeek":3,"plan":{"schedule":[]}}`

	draft, err := draftFromMessage(message(anthropic.BetaStopReasonEndTurn, draftJSON))
	if err != nil || draft.Name != "Powerbuilding" || draft.Weeks != 6 || draft.Summary != "Six weeks." {
		t.Errorf("finished: %+v, %v", draft, err)
	}
	if _, err := draftFromMessage(message(anthropic.BetaStopReasonRefusal, "")); !errors.Is(err, ErrDeclined) {
		t.Errorf("refused: err = %v, want ErrDeclined", err)
	}

	failures := []struct {
		name    string
		message anthropic.BetaMessage
	}{
		{"cut off", message(anthropic.BetaStopReasonMaxTokens, draftJSON[:20])},
		{"not json", message(anthropic.BetaStopReasonEndTurn, "Sure! Here's a program.")},
	}
	for _, c := range failures {
		if _, err := draftFromMessage(c.message); err == nil || errors.Is(err, ErrDeclined) {
			t.Errorf("%s: err = %v", c.name, err)
		}
	}
}
