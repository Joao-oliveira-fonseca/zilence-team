CREATE TABLE public.valorant_tactical_boards (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
 map_id text NOT NULL,
 document jsonb NOT NULL DEFAULT '{"tokens":[],"strokes":[]}'::jsonb CHECK (jsonb_typeof(document) = 'object'),
 notes text NOT NULL DEFAULT '',
 created_by uuid,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX valorant_tactical_boards_updated_idx ON public.valorant_tactical_boards(updated_at DESC);
CREATE INDEX valorant_tactical_boards_created_by_idx ON public.valorant_tactical_boards(created_by);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.valorant_tactical_boards TO authenticated;
GRANT ALL ON public.valorant_tactical_boards TO service_role;
ALTER TABLE public.valorant_tactical_boards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Coaches manage VALORANT tactics" ON public.valorant_tactical_boards FOR ALL TO authenticated USING ((select public.is_coach((select auth.uid())))) WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE TRIGGER valorant_tactical_boards_updated BEFORE UPDATE ON public.valorant_tactical_boards FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TABLE public.valorant_team_settings (
 id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
 name text NOT NULL DEFAULT 'ZILENCE' CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
 slogan text NOT NULL DEFAULT 'BUILT TO COMPETE.',
 logo_url text,
 about text,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.valorant_team_settings TO authenticated;
GRANT ALL ON public.valorant_team_settings TO service_role;
ALTER TABLE public.valorant_team_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read VALORANT identity" ON public.valorant_team_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Coaches insert VALORANT identity" ON public.valorant_team_settings FOR INSERT TO authenticated WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "Coaches update VALORANT identity" ON public.valorant_team_settings FOR UPDATE TO authenticated USING ((select public.is_coach((select auth.uid())))) WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE TRIGGER valorant_team_settings_updated BEFORE UPDATE ON public.valorant_team_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
INSERT INTO public.valorant_team_settings(id) VALUES (1);