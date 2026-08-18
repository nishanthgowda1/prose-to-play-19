CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  credits integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE OR REPLACE FUNCTION public.consume_credits(_amount integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE remaining integer;
BEGIN
  IF _amount IS NULL OR _amount < 0 OR _amount > 1000 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT';
  END IF;
  INSERT INTO public.profiles (id) VALUES (auth.uid()) ON CONFLICT (id) DO NOTHING;
  UPDATE public.profiles
     SET credits = credits - _amount, updated_at = now()
   WHERE id = auth.uid() AND credits >= _amount
   RETURNING credits INTO remaining;
  IF remaining IS NULL THEN
    RAISE EXCEPTION 'INSUFFICIENT_CREDITS';
  END IF;
  RETURN remaining;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_credits(integer) FROM public;
GRANT EXECUTE ON FUNCTION public.consume_credits(integer) TO authenticated;

ALTER TABLE public.clips ADD COLUMN IF NOT EXISTS camera text;
ALTER TABLE public.clips ADD COLUMN IF NOT EXISTS effect text;
ALTER TABLE public.clips ADD COLUMN IF NOT EXISTS mood text;
ALTER TABLE public.clips ADD COLUMN IF NOT EXISTS motion text;
ALTER TABLE public.clips ADD COLUMN IF NOT EXISTS resolution text;
ALTER TABLE public.clips ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'completed';