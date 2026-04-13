CREATE TABLE IF NOT EXISTS reports (
  id                 UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id         UUID        UNIQUE NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
  clarity_score      SMALLINT    NOT NULL CHECK (clarity_score BETWEEN 0 AND 100),
  confidence_score   SMALLINT    NOT NULL CHECK (confidence_score BETWEEN 0 AND 100),
  relevance_score    SMALLINT    NOT NULL CHECK (relevance_score BETWEEN 0 AND 100),
  filler_word_count  INTEGER     NOT NULL DEFAULT 0,
  top_strength       TEXT,
  top_improvement    TEXT,
  full_feedback      TEXT,
  generated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash  TEXT        UNIQUE NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens (user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_hash ON refresh_tokens (token_hash);
