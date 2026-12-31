CREATE TABLE IF NOT EXISTS public.mailbox_random_draw (
  admin_user_id text NOT NULL,
  mailbox_id text NOT NULL REFERENCES public.shared_mailbox(id) ON DELETE CASCADE,
  drawn_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (admin_user_id, mailbox_id)
);

CREATE INDEX IF NOT EXISTS mailbox_random_draw_admin_idx
  ON public.mailbox_random_draw (admin_user_id, drawn_at DESC);

CREATE OR REPLACE FUNCTION public.draw_random_mailbox(p_admin_user_id text)
RETURNS TABLE (
  mailbox_id text,
  email text,
  display_name text,
  drawn_count integer,
  total_count integer,
  exhausted boolean
)
LANGUAGE plpgsql
AS $$
DECLARE
  chosen public.shared_mailbox%ROWTYPE;
  total integer;
  drawn integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_admin_user_id, 0));

  SELECT count(*)::integer INTO total
  FROM public.shared_mailbox m
  WHERE m.admin_user_id = p_admin_user_id
    AND m.connection_status = 'connected';

  SELECT m.* INTO chosen
  FROM public.shared_mailbox m
  WHERE m.admin_user_id = p_admin_user_id
    AND m.connection_status = 'connected'
    AND NOT EXISTS (
      SELECT 1 FROM public.mailbox_random_draw d
      WHERE d.admin_user_id = p_admin_user_id AND d.mailbox_id = m.id
    )
  ORDER BY gen_random_uuid()
  LIMIT 1;

  IF FOUND THEN
    INSERT INTO public.mailbox_random_draw (admin_user_id, mailbox_id)
    VALUES (p_admin_user_id, chosen.id)
    ON CONFLICT DO NOTHING;
  END IF;

  SELECT count(*)::integer INTO drawn
  FROM public.mailbox_random_draw d
  JOIN public.shared_mailbox m ON m.id = d.mailbox_id
  WHERE d.admin_user_id = p_admin_user_id
    AND m.admin_user_id = p_admin_user_id
    AND m.connection_status = 'connected';

  RETURN QUERY SELECT
    chosen.id,
    chosen.email,
    chosen.display_name,
    drawn,
    total,
    (chosen.id IS NULL);
END;
$$;
