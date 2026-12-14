-- Non-destructive migration for an existing membership schema.
BEGIN;

CREATE OR REPLACE FUNCTION public.membership_keep_admin_expiry_null()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.admins WHERE user_id = NEW.id) THEN
    NEW.expires_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS membership_admin_expiry_guard ON public.users;
CREATE TRIGGER membership_admin_expiry_guard BEFORE UPDATE OF expires_at ON public.users
FOR EACH ROW EXECUTE FUNCTION public.membership_keep_admin_expiry_null();

CREATE OR REPLACE FUNCTION public.membership_clear_admin_expiry()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  UPDATE public.users SET expires_at = NULL WHERE id = NEW.user_id AND expires_at IS NOT NULL;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS membership_admin_expiry_on_grant ON public.admins;
CREATE TRIGGER membership_admin_expiry_on_grant AFTER INSERT OR UPDATE OF role ON public.admins
FOR EACH ROW EXECUTE FUNCTION public.membership_clear_admin_expiry();

UPDATE public.users SET expires_at = NULL
WHERE expires_at IS NOT NULL AND id IN (SELECT user_id FROM public.admins);
COMMIT;
