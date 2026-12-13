-- Run once in Supabase SQL Editor (keeps all existing data).
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS blocked boolean NOT NULL DEFAULT false;
GRANT SELECT (id, name, email, access_enabled, blocked, expires_at, created_at) ON public.users TO authenticated;
