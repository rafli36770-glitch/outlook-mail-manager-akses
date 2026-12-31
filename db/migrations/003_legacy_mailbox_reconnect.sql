ALTER TABLE public.shared_mailbox
  ALTER COLUMN encrypted_refresh_token DROP NOT NULL;

ALTER TABLE public.shared_mailbox
  ADD COLUMN IF NOT EXISTS connection_status text NOT NULL DEFAULT 'connected';

ALTER TABLE public.shared_mailbox
  ADD CONSTRAINT shared_mailbox_connection_status_check
  CHECK (connection_status IN ('connected', 'reconnect_required'));

-- Legacy Outlook mailbox metadata only. MSAL tokenCache is intentionally not imported:
-- it is incompatible with Mail Akses refresh-token storage and must be re-authorized.
INSERT INTO public.shared_mailbox
  (id, admin_user_id, email, display_name, encrypted_refresh_token, is_shared, connection_status, created_at, updated_at)
VALUES
  ('cmy9uk1ek0001l207c2w7qk1q', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'rikakitagawa@outlook.com', 'Rika Kitagawa', NULL, false, 'reconnect_required', '2026-12-30T08:02:08.54', now()),
  ('cmya23bn60001l208nixhley3', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'putripuspita0@outlook.com', 'Elisha Anjani', NULL, false, 'reconnect_required', '2026-12-30T11:33:05.586', now()),
  ('cmya29e9o0005l208is2utlz5', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'gheah0e7w@outlook.com', 'Alika Hanifah', NULL, false, 'reconnect_required', '2026-12-30T11:37:48.924', now()),
  ('cmya2fyw70003jq07c9kpb8dz', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'ElinaAdelia@outlook.com', 'Veyra Nirmala', NULL, false, 'reconnect_required', '2026-12-30T11:42:55.591', now()),
  ('cmya2opc50001l208ktlqnck7', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'clarissawulandari@outlook.com', 'Maureen Adelia', NULL, false, 'reconnect_required', '2026-12-30T11:49:43.109', now()),
  ('cmya45e8m0001js08szbje4ny', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'zelinecandrakirana@outlook.com', 'Alvira ZivanaMahardika', NULL, false, 'reconnect_required', '2026-12-30T12:30:41.495', now()),
  ('cmya7ax720001jv080pdqwlr7', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'amara037euw2amara037euw@outlook.com', 'Celine Setiawan', NULL, false, 'reconnect_required', '2026-12-30T13:58:58.191', now()),
  ('cmya7cu0t0001lc0734cfsyyc', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'nayaramaharani@outlook.com', 'Livia Freya', NULL, false, 'reconnect_required', '2026-12-30T14:00:27.39', now()),
  ('cmya7en3j0003lc07d0ofemk1', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'saskiajayanti@outlook.com', 'Naya Wijaya', NULL, false, 'reconnect_required', '2026-12-30T14:01:51.727', now()),
  ('cmya7msst0003l7074hjmjivi', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'nauraramadhani1952@outlook.com', 'Zivana Gendis', NULL, false, 'reconnect_required', '2026-12-30T14:08:12.365', now()),
  ('cmyaxnd9e0002lb07b39ws8uw', '71fa9ff6-b426-4b24-a06b-0ea9f5178992', 'Rafli36778@outlook.com', 'Muhammad Rafli', NULL, false, 'reconnect_required', '2026-12-31T02:16:28.899', now())
ON CONFLICT (admin_user_id, email) DO NOTHING;
