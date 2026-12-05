-- Enforces invite-only signups on Supabase auth.users (covering both email
-- registrations and external OAuth providers).
--
-- Managed users are added cleanly via `backend/scripts/invite-user.sh`
-- (or direct SQL INSERT into public.invited_emails).

CREATE TABLE IF NOT EXISTS public.invited_emails (
  email text PRIMARY KEY,
  note text,
  invited_at timestamp with time zone NOT NULL DEFAULT now()
);

REVOKE ALL ON TABLE public.invited_emails FROM anon, authenticated;
GRANT ALL ON TABLE public.invited_emails TO service_role, supabase_admin;

CREATE OR REPLACE FUNCTION public.enforce_invite_only_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  normalized_email text;
BEGIN
  normalized_email := lower(trim(COALESCE(NEW.email, '')));
  IF normalized_email = '' THEN
    RAISE EXCEPTION 'Invite required: email cannot be empty' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.invited_emails WHERE lower(trim(email)) = normalized_email
  ) THEN
    RAISE EXCEPTION 'This LuminaRead server is invite-only (% is not allowlisted)', normalized_email
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS luminaread_enforce_invite_only ON auth.users;
CREATE TRIGGER luminaread_enforce_invite_only
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_invite_only_user();
