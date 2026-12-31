ALTER TABLE public.shared_mailbox
  ALTER COLUMN is_shared SET DEFAULT true;

UPDATE public.shared_mailbox
SET is_shared = true, updated_at = now()
WHERE is_shared = false;
