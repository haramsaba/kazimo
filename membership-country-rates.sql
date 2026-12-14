-- Non-destructive migration: preserve existing prices and payment history.
BEGIN;

CREATE TABLE IF NOT EXISTS public.country_rates (
  country text NOT NULL CHECK (country IN ('IN', 'PK')),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  rate numeric(20,2) NOT NULL CHECK (rate > 0),
  PRIMARY KEY (country, plan_id)
);

INSERT INTO public.country_rates (country, plan_id, rate)
SELECT country, id, CASE WHEN country = 'IN' THEN price_inr ELSE round(price_inr * exchange_rate, 2) END
FROM public.plans CROSS JOIN (VALUES ('IN'), ('PK')) AS countries(country)
ON CONFLICT (country, plan_id) DO NOTHING;

ALTER TABLE public.country_rates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.country_rates FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.country_rates TO service_role;
COMMIT;
