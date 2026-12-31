CREATE TABLE IF NOT EXISTS public.shared_mailbox (
  id text PRIMARY KEY,
  admin_user_id text NOT NULL,
  email text NOT NULL,
  display_name text NOT NULL DEFAULT '',
  encrypted_refresh_token text NOT NULL,
  is_shared boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (admin_user_id, email)
);

CREATE INDEX IF NOT EXISTS shared_mailbox_shared_idx
  ON public.shared_mailbox (is_shared, created_at DESC);
