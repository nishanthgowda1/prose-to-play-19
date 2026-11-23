ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS reserved_credits integer NOT NULL DEFAULT 0;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_reserved_nonnegative CHECK (reserved_credits >= 0);
REVOKE INSERT, UPDATE ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT INSERT (id, display_name), UPDATE (display_name) ON public.profiles TO authenticated;

CREATE TABLE public.render_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  cost integer NOT NULL CHECK (cost > 0),
  job_id text UNIQUE,
  state text NOT NULL DEFAULT 'reserved' CHECK (state IN ('reserved', 'completed', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.render_jobs TO authenticated;
GRANT ALL ON public.render_jobs TO service_role;
REVOKE INSERT, UPDATE, DELETE ON public.render_jobs FROM PUBLIC, anon, authenticated;
ALTER TABLE public.render_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY render_jobs_read_own ON public.render_jobs FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.consume_credits(_amount integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE remaining integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
  IF _amount IS NULL OR _amount <= 0 OR _amount > 1000 THEN RAISE EXCEPTION 'INVALID_AMOUNT'; END IF;
  INSERT INTO public.profiles (id) VALUES (auth.uid()) ON CONFLICT (id) DO NOTHING;
  UPDATE public.profiles SET credits = credits - _amount, reserved_credits = reserved_credits + _amount, updated_at = now()
  WHERE id = auth.uid() AND credits >= _amount RETURNING credits INTO remaining;
  IF remaining IS NULL THEN RAISE EXCEPTION 'INSUFFICIENT_CREDITS'; END IF;
  RETURN remaining;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_credits(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_credits(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.refund_credits(_amount integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE held integer; returned integer; remaining integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
  IF _amount IS NULL OR _amount <= 0 OR _amount > 1000 THEN RAISE EXCEPTION 'INVALID_AMOUNT'; END IF;
  SELECT reserved_credits INTO held FROM public.profiles WHERE id = auth.uid() FOR UPDATE;
  IF held IS NULL THEN RAISE EXCEPTION 'NO_PROFILE'; END IF;
  returned := LEAST(held, _amount);
  UPDATE public.profiles SET credits = credits + returned, reserved_credits = reserved_credits - returned, updated_at = now()
  WHERE id = auth.uid() RETURNING credits INTO remaining;
  RETURN remaining;
END;
$$;
REVOKE ALL ON FUNCTION public.refund_credits(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.refund_credits(integer) TO authenticated;

CREATE FUNCTION public.claim_render_reservation(_user_id uuid, _cost integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE reservation uuid;
BEGIN
  IF _cost IS NULL OR _cost <= 0 OR _cost > 1000 THEN RAISE EXCEPTION 'INVALID_AMOUNT'; END IF;
  UPDATE public.profiles SET reserved_credits = reserved_credits - _cost WHERE id = _user_id AND reserved_credits >= _cost;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_RESERVED_CREDITS'; END IF;
  INSERT INTO public.render_jobs (user_id, cost) VALUES (_user_id, _cost) RETURNING id INTO reservation;
  RETURN reservation;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_render_reservation(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_render_reservation(uuid, integer) TO service_role;

CREATE FUNCTION public.settle_render_reservation(_user_id uuid, _reservation uuid, _state text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE spent integer; current_state text;
BEGIN
  IF _state NOT IN ('completed', 'failed') THEN RAISE EXCEPTION 'INVALID_STATE'; END IF;
  PERFORM 1 FROM public.profiles WHERE id = _user_id FOR UPDATE;
  SELECT cost, state INTO spent, current_state FROM public.render_jobs WHERE id = _reservation AND user_id = _user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'JOB_NOT_FOUND'; END IF;
  IF current_state <> 'reserved' THEN RETURN; END IF;
  UPDATE public.render_jobs SET state = _state WHERE id = _reservation;
  IF _state = 'failed' THEN UPDATE public.profiles SET credits = credits + spent, updated_at = now() WHERE id = _user_id; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.settle_render_reservation(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_render_reservation(uuid, uuid, text) TO service_role;

CREATE TABLE public.prompt_usage (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id),
  window_start timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 0
);
GRANT ALL ON public.prompt_usage TO service_role;
REVOKE ALL ON public.prompt_usage FROM PUBLIC, anon, authenticated;
ALTER TABLE public.prompt_usage ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.allow_prompt_expansion()
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE requests integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'UNAUTHENTICATED'; END IF;
  INSERT INTO public.profiles (id) VALUES (auth.uid()) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.prompt_usage (user_id, window_start, request_count) VALUES (auth.uid(), now(), 1)
  ON CONFLICT (user_id) DO UPDATE SET
    request_count = CASE WHEN prompt_usage.window_start < now() - interval '1 minute' THEN 1 ELSE prompt_usage.request_count + 1 END,
    window_start = CASE WHEN prompt_usage.window_start < now() - interval '1 minute' THEN now() ELSE prompt_usage.window_start END
  RETURNING request_count INTO requests;
  RETURN requests <= 20;
END;
$$;
REVOKE ALL ON FUNCTION public.allow_prompt_expansion() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.allow_prompt_expansion() TO authenticated;