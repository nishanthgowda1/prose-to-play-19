CREATE TABLE public.clips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  idea text NOT NULL,
  prompt text NOT NULL,
  style text,
  aspect text,
  seconds text,
  favorite boolean NOT NULL DEFAULT false,
  storage_path text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.clips TO authenticated;
GRANT ALL ON public.clips TO service_role;

ALTER TABLE public.clips ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own clips" ON public.clips
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own clips" ON public.clips
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own clips" ON public.clips
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own clips" ON public.clips
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX clips_user_created_idx ON public.clips (user_id, created_at DESC);

CREATE POLICY "Users can read their own clip files" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'clips' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can upload their own clip files" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'clips' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can update their own clip files" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'clips' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "Users can delete their own clip files" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'clips' AND auth.uid()::text = (storage.foldername(name))[1]);