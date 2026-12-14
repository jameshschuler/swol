package programai

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"strings"

	"github.com/anthropics/anthropic-sdk-go/v2"
	"github.com/anthropics/anthropic-sdk-go/v2/option"
	"github.com/anthropics/anthropic-sdk-go/v2/shared/constant"
)

const model = "claude-opus-5-5"

var ErrDeclined = errors.New("claude declined to write this program")

type Exercise struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

type Program struct {
	Name        string          `json:"name"`
	Weeks       int16           `json:"weeks"`
	DaysPerWeek int16           `json:"daysPerWeek"`
	Plan        json.RawMessage `json:"plan"`
}

type Request struct {
	Instruction string
	Current     *Program
	Exercises   []Exercise
}

type Draft struct {
	Program
	Summary string `json:"summary"`
}

type Client struct {
	client anthropic.Client
}

func New(apiKey string) *Client {
	return &Client{client: anthropic.NewClient(option.WithAPIKey(apiKey))}
}

func (c *Client) Draft(ctx context.Context, req Request) (Draft, error) {
	prompt, err := userPrompt(req)
	if err != nil {
		return Draft{}, err
	}

	stream := c.client.Beta.Messages.NewStreaming(ctx, anthropic.BetaMessageNewParams{
		Model:     model,
		MaxTokens: 64000,
		Betas:     []anthropic.AnthropicBeta{anthropic.AnthropicBetaServerSideFallback2026_07_01},
		Fallbacks: anthropic.BetaFallbacksParamUnion{OfDefault: constant.ValueOf[constant.Default]()},
		System:    []anthropic.BetaTextBlockParam{{Text: systemPrompt}},
		OutputConfig: anthropic.BetaOutputConfigParam{
			Effort: anthropic.BetaOutputConfigEffortMedium,
			Format: anthropic.BetaJSONOutputFormatParam{Schema: draftSchema(req.Exercises)},
		},
		Messages: []anthropic.BetaMessageParam{
			anthropic.NewBetaUserMessage(anthropic.NewBetaTextBlock(prompt)),
		},
	})
	defer func() { _ = stream.Close() }()
	message := anthropic.BetaMessage{}
	for stream.Next() {
		if err := message.Accumulate(stream.Current()); err != nil {
			return Draft{}, fmt.Errorf("read claude stream: %w", err)
		}
	}
	if err := stream.Err(); err != nil {
		return Draft{}, fmt.Errorf("draft program: %w", err)
	}
	return draftFromMessage(message)
}

func draftFromMessage(message anthropic.BetaMessage) (Draft, error) {
	switch message.StopReason {
	case anthropic.BetaStopReasonRefusal:
		return Draft{}, ErrDeclined
	case anthropic.BetaStopReasonMaxTokens:
		return Draft{}, errors.New("draft program: response hit max tokens")
	}
	var draft Draft
	if err := json.Unmarshal([]byte(responseText(message)), &draft); err != nil {
		return Draft{}, fmt.Errorf("parse draft: %w", err)
	}
	return draft, nil
}

func responseText(message anthropic.BetaMessage) string {
	var text strings.Builder
	for _, block := range message.Content {
		if block.Type == "text" {
			text.WriteString(block.Text)
		}
	}
	return text.String()
}

func userPrompt(req Request) (string, error) {
	exercises, err := json.Marshal(req.Exercises)
	if err != nil {
		return "", err
	}
	var prompt strings.Builder
	fmt.Fprintf(&prompt, "<exercises>\n%s\n</exercises>\n\n", exercises)
	if req.Current != nil {
		current, err := json.Marshal(req.Current)
		if err != nil {
			return "", err
		}
		fmt.Fprintf(&prompt, "<current_program>\n%s\n</current_program>\n\nRevise the current program as asked. Keep everything the request doesn't mention.\n\n", current)
	}
	fmt.Fprintf(&prompt, "<request>\n%s\n</request>", req.Instruction)
	return prompt.String(), nil
}

const systemPrompt = `You write strength training programs for a lifting tracker. The lifter describes what they want, or asks for a change to their current program, and you return the whole program.

How the program is shaped:
- weeks (1-52) and daysPerWeek (1-7) set the size. Training days only; rest days between them aren't counted.
- plan.workouts are the distinct sessions, each with a short id ("a", "b", ...), a name like "Heavy Bench & Posterior Chain" and its exercises. Reuse a workout across days instead of repeating it.
- Each exercise picks an exerciseId from the lifter's exercise list, a prescription in plain text ("1 × RM + 3 back-offs", "3 × 8-12", "4 × 30 s"), and mainLift for the lifts the program is built around.
- plan.progression has one row per week, in order: the top set target, the back-off scheme and the week's focus. Use empty strings for weeks that don't change the main lifts.
- plan.schedule has one row per week and one entry per day: the id of that day's workout, or "" for a day left open.
- plan.notes holds program-wide guidance such as rest times.

Only use exercises from the list. If the program calls for one that's missing, use the closest match and say so in summary.

summary is one or two plain sentences for the lifter: what you built or what you changed, and any substitutions.`

func draftSchema(exercises []Exercise) map[string]any {
	exerciseIDs := make([]string, len(exercises))
	for i, exercise := range exercises {
		exerciseIDs[i] = exercise.ID
	}
	str := map[string]any{"type": "string"}
	return object(map[string]any{
		"summary":     str,
		"name":        str,
		"weeks":       map[string]any{"type": "integer"},
		"daysPerWeek": map[string]any{"type": "integer"},
		"plan": object(map[string]any{
			"notes": str,
			"progression": array(object(map[string]any{
				"topSet":  str,
				"backOff": str,
				"focus":   str,
			})),
			"workouts": array(object(map[string]any{
				"id":   str,
				"name": str,
				"exercises": array(object(map[string]any{
					"exerciseId":   map[string]any{"type": "string", "enum": exerciseIDs},
					"prescription": str,
					"mainLift":     map[string]any{"type": "boolean"},
				})),
			})),
			"schedule": array(array(str)),
		}),
	})
}

func object(properties map[string]any) map[string]any {
	required := make([]string, 0, len(properties))
	for name := range properties {
		required = append(required, name)
	}
	slices.Sort(required)
	return map[string]any{
		"type":                 "object",
		"properties":           properties,
		"required":             required,
		"additionalProperties": false,
	}
}

func array(items map[string]any) map[string]any {
	return map[string]any{"type": "array", "items": items}
}
