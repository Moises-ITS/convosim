CREATE TYPE session_status AS ENUM ('created', 'active', 'ended', 'analyzed');

CREATE TABLE IF NOT EXISTS sessions (
  id          UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID           NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  scenario_id UUID           NOT NULL REFERENCES scenarios (id),
  persona_id  UUID           NOT NULL REFERENCES personas (id),
  status      session_status NOT NULL DEFAULT 'active',
  started_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  ended_at    TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sessions_user   ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON sessions (status);
CREATE INDEX IF NOT EXISTS idx_sessions_cursor ON sessions (user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id  UUID        NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
  role        TEXT        NOT NULL CHECK (role IN ('user', 'assistant')),
  content     TEXT        NOT NULL,
  token_count INTEGER,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_session    ON messages (session_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (session_id, created_at ASC);
