-- Run once in Supabase SQL Editor (keeps all existing data).
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS blocked boolean NOT NULL DEFAULT false;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS device_hash text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS access_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS expires_at timestamptz;
GRANT SELECT (id, name, email, access_enabled, blocked, expires_at, created_at) ON public.users TO authenticated;
