-- Track credit cost and failure reason per render for the generation history page
ALTER TABLE public.clips
  ADD COLUMN IF NOT EXISTS cost integer,
  ADD COLUMN IF NOT EXISTS error_message text;