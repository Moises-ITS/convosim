CREATE TABLE IF NOT EXISTS scenarios (
  id                   UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  type                 TEXT        UNIQUE NOT NULL,
  title                TEXT        NOT NULL,
  description          TEXT        NOT NULL,
  default_persona_vars JSONB       NOT NULL DEFAULT '{}',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS personas (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  scenario_id UUID        NOT NULL REFERENCES scenarios (id) ON DELETE CASCADE,
  name        TEXT        NOT NULL,
  role        TEXT        NOT NULL,
  mood        TEXT        NOT NULL,
  agenda      TEXT        NOT NULL,
  backstory   TEXT        NOT NULL,
  extra_vars  JSONB       NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_personas_scenario ON personas (scenario_id);
