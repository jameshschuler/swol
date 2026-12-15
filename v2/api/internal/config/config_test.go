package config

import "testing"

func TestLoadProgramDrafting(t *testing.T) {
	cases := []struct {
		name, flag, key string
		want            bool
		wantErr         bool
	}{
		{"off by default", "", "", false, false},
		{"key alone keeps it off", "", "sk-ant-test", false, false},
		{"on with a key", "true", "sk-ant-test", true, false},
		{"on without a key", "true", "", false, true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			t.Setenv("DATABASE_URL", "postgres://localhost/swol")
			t.Setenv("SUPABASE_URL", "https://example.supabase.co")
			t.Setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test")
			t.Setenv("FEATURE_PROGRAM_DRAFTING", c.flag)
			t.Setenv("ANTHROPIC_API_KEY", c.key)
			cfg, err := Load()
			if (err != nil) != c.wantErr {
				t.Fatalf("err = %v", err)
			}
			if cfg.ProgramDrafting != c.want {
				t.Errorf("ProgramDrafting = %v", cfg.ProgramDrafting)
			}
		})
	}
}
