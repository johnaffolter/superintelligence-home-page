CREATE TABLE IF NOT EXISTS __SCHEMA__.research_desk_runs (
  day date PRIMARY KEY,
  harvest_id bigint NOT NULL,
  policy_version text NOT NULL,
  state text NOT NULL CHECK (state IN ('running', 'written', 'held', 'skipped', 'failed')),
  model text,
  checks jsonb NOT NULL DEFAULT '[]'::jsonb,
  draft jsonb,
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  CHECK ((state = 'written') = (draft IS NOT NULL)),
  CHECK ((state = 'running') = (finished_at IS NULL))
);
