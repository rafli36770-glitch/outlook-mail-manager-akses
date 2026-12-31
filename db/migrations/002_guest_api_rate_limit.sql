CREATE TABLE IF NOT EXISTS public.guest_api_rate_limit (
  rate_key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS guest_api_rate_limit_updated_idx
  ON public.guest_api_rate_limit (updated_at);
