-- WARNING: This transaction deletes and replaces ALL DATA in public.users,
-- public.payments, public.admins, public.plans and public.country_rates.
-- Back up these tables first.
-- DROP uses RESTRICT, not CASCADE; unrelated dependencies make it fail.
BEGIN;

DROP TABLE IF EXISTS public.payments;
DROP TABLE IF EXISTS public.country_rates;
DROP TABLE IF EXISTS public.admins;
DROP TABLE IF EXISTS public.users;
DROP TABLE IF EXISTS public.plans;

CREATE TABLE public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  email text NOT NULL,
  access_enabled boolean NOT NULL DEFAULT false,
  blocked boolean NOT NULL DEFAULT false,
  expires_at timestamptz,
  device_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (device_hash IS NULL OR device_hash ~ '^[0-9a-f]{64}$')
);

CREATE TABLE public.admins (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('super_admin', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  plan_days integer NOT NULL CHECK (plan_days > 0),
  price_inr numeric(12,2) NOT NULL CHECK (price_inr > 0),
  exchange_rate numeric(12,4) NOT NULL CHECK (exchange_rate > 0),
  enabled boolean NOT NULL DEFAULT true
);

CREATE TABLE public.country_rates (
  country text NOT NULL CHECK (country IN ('IN', 'PK')),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  rate numeric(20,2) NOT NULL CHECK (rate > 0),
  PRIMARY KEY (country, plan_id)
);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  plan_name text NOT NULL,
  plan_days integer NOT NULL CHECK (plan_days > 0),
  country text NOT NULL CHECK (country IN ('IN', 'PK')),
  currency text NOT NULL CHECK (currency IN ('INR', 'PKR')),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  transaction_id text NOT NULL CHECK (length(trim(transaction_id)) BETWEEN 3 AND 150),
  screenshot_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES public.admins(user_id) ON DELETE RESTRICT,
  UNIQUE (country, transaction_id)
);

CREATE INDEX membership_payments_user_idx ON public.payments(user_id, created_at DESC);
CREATE INDEX membership_payments_pending_idx ON public.payments(created_at DESC) WHERE status = 'pending';

INSERT INTO public.plans (name, plan_days, price_inr, exchange_rate) VALUES
  ('1 Month', 30, 800, 3.30),
  ('6 Month', 180, 3600, 3.30),
  ('12 Months', 365, 7200, 3.30);

INSERT INTO public.country_rates (country, plan_id, rate)
SELECT country, id, CASE WHEN country = 'IN' THEN price_inr ELSE round(price_inr * exchange_rate, 2) END
FROM public.plans CROSS JOIN (VALUES ('IN'), ('PK')) AS countries(country);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.country_rates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.users, public.payments, public.admins, public.plans FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.country_rates FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.plans TO anon, authenticated;
GRANT SELECT (id, name, email, access_enabled, blocked, expires_at, created_at) ON public.users TO authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT ALL ON public.users, public.payments, public.admins, public.plans TO service_role;
GRANT ALL ON public.country_rates TO service_role;

CREATE POLICY membership_enabled_plans ON public.plans FOR SELECT TO anon, authenticated USING (enabled);
CREATE POLICY membership_own_profile ON public.users FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY membership_own_payments ON public.payments FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.membership_keep_admin_expiry_null()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.admins WHERE user_id = NEW.id) THEN
    NEW.expires_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER membership_admin_expiry_guard BEFORE UPDATE OF expires_at ON public.users
FOR EACH ROW EXECUTE FUNCTION public.membership_keep_admin_expiry_null();

CREATE OR REPLACE FUNCTION public.membership_clear_admin_expiry()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public AS $$
BEGIN
  UPDATE public.users SET expires_at = NULL WHERE id = NEW.user_id AND expires_at IS NOT NULL;
  RETURN NEW;
END;
$$;
CREATE TRIGGER membership_admin_expiry_on_grant AFTER INSERT OR UPDATE OF role ON public.admins
FOR EACH ROW EXECUTE FUNCTION public.membership_clear_admin_expiry();

CREATE OR REPLACE FUNCTION public.membership_bind_device(p_user_id uuid, p_device_hash text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE v_hash text;
BEGIN
  IF p_device_hash IS NULL OR p_device_hash !~ '^[0-9a-f]{64}$' THEN
    RAISE EXCEPTION 'Invalid device identifier';
  END IF;
  SELECT device_hash INTO v_hash FROM public.users WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'User not found'; END IF;
  IF v_hash IS NULL THEN
    UPDATE public.users SET device_hash = p_device_hash WHERE id = p_user_id;
    RETURN true;
  END IF;
  RETURN v_hash = p_device_hash;
END;
$$;

CREATE OR REPLACE FUNCTION public.membership_review_payment(p_payment_id uuid, p_admin_id uuid, p_decision text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $$
DECLARE v_payment public.payments%ROWTYPE;
BEGIN
  IF p_decision NOT IN ('approved', 'rejected') THEN RAISE EXCEPTION 'Invalid decision'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.admins WHERE user_id = p_admin_id AND role IN ('admin', 'super_admin')) THEN
    RAISE EXCEPTION 'Admin required';
  END IF;
  SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment not found'; END IF;
  IF v_payment.status <> 'pending' THEN RAISE EXCEPTION 'Payment already reviewed'; END IF;
  IF p_decision = 'approved' THEN
    UPDATE public.users SET access_enabled = true, expires_at = now() + make_interval(days => v_payment.plan_days)
    WHERE id = v_payment.user_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'User not found'; END IF;
  END IF;
  UPDATE public.payments SET status = p_decision, reviewed_at = now(), reviewed_by = p_admin_id
  WHERE id = p_payment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.membership_bind_device(uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.membership_review_payment(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.membership_bind_device(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.membership_review_payment(uuid, uuid, text) TO service_role;

COMMIT;
