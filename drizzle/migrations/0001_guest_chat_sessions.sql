CREATE TABLE public.guest_chat_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 token_hash text NOT NULL UNIQUE,
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
 last_request_at timestamptz
);
GRANT ALL ON public.guest_chat_sessions TO service_role;
ALTER TABLE public.guest_chat_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.guest_chat_sessions FROM anon, authenticated;