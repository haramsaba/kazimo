-- Apply after the existing membership schema. This migration preserves users and payments.
BEGIN;

CREATE TABLE IF NOT EXISTS public.user_device_lock (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  device_fingerprint text NOT NULL,
  ip_address text,
  first_login_time timestamptz NOT NULL DEFAULT now(),
  warning_count integer NOT NULL DEFAULT 0 CHECK (warning_count BETWEEN 0 AND 2),
  is_blocked boolean NOT NULL DEFAULT false,
  is_locked boolean NOT NULL DEFAULT true
);
ALTER TABLE public.user_device_lock ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_device_lock FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.user_device_lock TO service_role;

CREATE OR REPLACE FUNCTION public.membership_check_device(
  p_user_id uuid, p_fingerprint text, p_cookie_hash text, p_ip_address text
) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
DECLARE
  v_old_hash text;
  v_device public.user_device_lock%ROWTYPE;
BEGIN
  IF p_fingerprint IS NULL OR p_fingerprint !~ '^[0-9a-f]{64}$'
     OR p_cookie_hash IS NULL OR p_cookie_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid device identifier';
  END IF;
  SELECT device_hash INTO v_old_hash FROM public.users WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'User not found'; END IF;
  SELECT * INTO v_device FROM public.user_device_lock WHERE user_id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    INSERT INTO public.user_device_lock (user_id, device_fingerprint, ip_address)
    VALUES (p_user_id, CASE WHEN v_old_hash IS NULL THEN p_fingerprint ELSE 'legacy:' || v_old_hash END, p_ip_address)
    RETURNING * INTO v_device;
  END IF;
  IF v_device.is_blocked THEN RETURN 'blocked'; END IF;
  IF NOT v_device.is_locked OR v_device.device_fingerprint = p_fingerprint
     OR v_device.device_fingerprint = 'legacy:' || p_cookie_hash THEN
    UPDATE public.user_device_lock
      SET device_fingerprint = p_fingerprint, is_locked = true
      WHERE user_id = p_user_id;
    UPDATE public.users SET device_hash = p_cookie_hash WHERE id = p_user_id;
    RETURN 'allowed';
  END IF;
  IF v_device.warning_count < 2 THEN
    UPDATE public.user_device_lock SET warning_count = warning_count + 1 WHERE user_id = p_user_id
      RETURNING * INTO v_device;
    RETURN 'warning' || v_device.warning_count;
  END IF;
  UPDATE public.user_device_lock SET is_blocked = true WHERE user_id = p_user_id;
  UPDATE public.users SET blocked = true WHERE id = p_user_id;
  RETURN 'blocked';
END;
$$;

CREATE OR REPLACE FUNCTION public.membership_reset_device(p_user_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  PERFORM 1 FROM public.users WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  DELETE FROM public.user_device_lock WHERE user_id = p_user_id;
  UPDATE public.users SET device_hash = NULL WHERE id = p_user_id;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.membership_set_block(
  p_user_id uuid, p_blocked boolean, p_expires_at timestamptz
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public AS $$
BEGIN
  UPDATE public.users SET blocked = p_blocked, access_enabled = NOT p_blocked, expires_at = p_expires_at
    WHERE id = p_user_id;
  IF NOT FOUND THEN RETURN false; END IF;
  IF NOT p_blocked THEN
    UPDATE public.user_device_lock SET is_blocked = false WHERE user_id = p_user_id;
  END IF;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.membership_check_device(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.membership_reset_device(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.membership_set_block(uuid, boolean, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.membership_check_device(uuid, text, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.membership_reset_device(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.membership_set_block(uuid, boolean, timestamptz) TO service_role;

COMMIT;
