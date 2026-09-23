CREATE OR REPLACE FUNCTION public.refund_credits(_amount integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE remaining integer;
BEGIN
  IF _amount IS NULL OR _amount <= 0 OR _amount > 1000 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT';
  END IF;
  UPDATE public.profiles
     SET credits = credits + _amount, updated_at = now()
   WHERE id = auth.uid()
   RETURNING credits INTO remaining;
  IF remaining IS NULL THEN
    RAISE EXCEPTION 'NO_PROFILE';
  END IF;
  RETURN remaining;
END;
$$;

REVOKE ALL ON FUNCTION public.refund_credits(integer) FROM public;
GRANT EXECUTE ON FUNCTION public.refund_credits(integer) TO authenticated;