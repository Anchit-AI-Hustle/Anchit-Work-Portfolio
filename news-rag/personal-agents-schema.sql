CREATE TABLE IF NOT EXISTS personal_agents (
  agent_id TEXT PRIMARY KEY,
  owner_hash TEXT NOT NULL,
  brand TEXT NOT NULL CHECK (brand IN ('et','toi')),
  name TEXT NOT NULL,
  objective TEXT NOT NULL,
  topics_json TEXT NOT NULL,
  config_json TEXT NOT NULL,
  frequency TEXT NOT NULL CHECK (frequency IN ('Daily','Weekly')),
  delivery_time TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','deleted')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_run_at TEXT,
  next_run_at TEXT
);
CREATE INDEX IF NOT EXISTS personal_agents_due ON personal_agents(status,next_run_at);
CREATE INDEX IF NOT EXISTS personal_agents_owner ON personal_agents(owner_hash,status,created_at);\nCREATE UNIQUE INDEX IF NOT EXISTS personal_agents_one_active_per_owner ON personal_agents(owner_hash) WHERE status='active';
CREATE TABLE IF NOT EXISTS agent_briefings (
  briefing_id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL REFERENCES personal_agents(agent_id) ON DELETE CASCADE,
  owner_hash TEXT NOT NULL,
  brand TEXT NOT NULL CHECK (brand IN ('et','toi')),
  generated_at TEXT NOT NULL,
  content_json TEXT NOT NULL,
  sources_json TEXT NOT NULL,
  freshness_status TEXT NOT NULL DEFAULT 'reference_only'
);
CREATE INDEX IF NOT EXISTS agent_briefings_owner_time ON agent_briefings(owner_hash,agent_id,generated_at);
