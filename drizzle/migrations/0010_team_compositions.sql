CREATE TABLE public.team_compositions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game text NOT NULL CHECK (game IN ('lol','valorant')),
  name text NOT NULL,
  map text,
  picks jsonb NOT NULL DEFAULT '[]'::jsonb,
  notes text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX team_compositions_game_idx ON public.team_compositions (game, updated_at DESC);
ALTER TABLE public.team_compositions ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.team_compositions TO authenticated;
CREATE POLICY "Coaches manage compositions" ON public.team_compositions FOR ALL TO authenticated
  USING ((select public.is_coach((select auth.uid())))) WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE TRIGGER team_compositions_updated_at BEFORE UPDATE ON public.team_compositions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();