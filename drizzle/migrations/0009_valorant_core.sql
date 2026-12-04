CREATE TYPE public.valorant_role AS ENUM ('duelist','initiator','controller','sentinel','flex');
CREATE TYPE public.roster_slot AS ENUM ('starter','reserve');

CREATE TABLE public.valorant_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname text NOT NULL,
  real_name text,
  avatar_url text,
  main_role public.valorant_role NOT NULL DEFAULT 'flex',
  secondary_role public.valorant_role,
  is_igl boolean NOT NULL DEFAULT false,
  roster_slot public.roster_slot NOT NULL DEFAULT 'starter',
  rank text,
  region text,
  description text,
  status public.player_status NOT NULL DEFAULT 'active',
  user_id uuid UNIQUE,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.my_valorant_player_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.valorant_players WHERE user_id = auth.uid() LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.my_valorant_player_id() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_valorant_player_id() TO authenticated, service_role;

CREATE TABLE public.valorant_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.valorant_players(id) ON DELETE CASCADE,
  coach_id uuid,
  coach_name text,
  scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  comments jsonb NOT NULL DEFAULT '{}'::jsonb,
  overall numeric,
  visibility public.visibility_level NOT NULL DEFAULT 'player',
  evaluated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.valorant_evaluations (player_id, evaluated_at DESC);

CREATE TABLE public.valorant_agent_pool (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES public.valorant_players(id) ON DELETE CASCADE,
  agent_id text NOT NULL,
  agent_name text NOT NULL,
  rating smallint NOT NULL DEFAULT 3,
  comment text,
  visibility public.visibility_level NOT NULL DEFAULT 'player',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (player_id, agent_id)
);

CREATE TABLE public.valorant_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  event_type public.event_type NOT NULL DEFAULT 'training',
  description text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  location text,
  opponent text,
  participant_ids uuid[] NOT NULL DEFAULT '{}',
  visibility public.visibility_level NOT NULL DEFAULT 'team',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.valorant_events (starts_at);

CREATE TABLE public.valorant_coach_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  player_id uuid REFERENCES public.valorant_players(id) ON DELETE SET NULL,
  pinned boolean NOT NULL DEFAULT false,
  author_name text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON public.valorant_coach_notes (player_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.valorant_players, public.valorant_evaluations, public.valorant_agent_pool, public.valorant_events, public.valorant_coach_notes TO authenticated;
GRANT ALL ON public.valorant_players, public.valorant_evaluations, public.valorant_agent_pool, public.valorant_events, public.valorant_coach_notes TO service_role;

ALTER TABLE public.valorant_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.valorant_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.valorant_agent_pool ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.valorant_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.valorant_coach_notes ENABLE ROW LEVEL SECURITY;

-- players: coach full; players see the roster
CREATE POLICY "vp read" ON public.valorant_players FOR SELECT TO authenticated
  USING ((select public.is_coach((select auth.uid()))) OR (select public.my_valorant_player_id()) IS NOT NULL);
CREATE POLICY "vp insert" ON public.valorant_players FOR INSERT TO authenticated WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "vp update" ON public.valorant_players FOR UPDATE TO authenticated USING ((select public.is_coach((select auth.uid())))) WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "vp delete" ON public.valorant_players FOR DELETE TO authenticated USING ((select public.is_coach((select auth.uid()))));

CREATE POLICY "ve read" ON public.valorant_evaluations FOR SELECT TO authenticated
  USING ((select public.is_coach((select auth.uid()))) OR (visibility <> 'private' AND player_id = (select public.my_valorant_player_id())));
CREATE POLICY "ve insert" ON public.valorant_evaluations FOR INSERT TO authenticated WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "ve update" ON public.valorant_evaluations FOR UPDATE TO authenticated USING ((select public.is_coach((select auth.uid())))) WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "ve delete" ON public.valorant_evaluations FOR DELETE TO authenticated USING ((select public.is_coach((select auth.uid()))));

CREATE POLICY "vap read" ON public.valorant_agent_pool FOR SELECT TO authenticated
  USING ((select public.is_coach((select auth.uid()))) OR (visibility = 'team' AND (select public.my_valorant_player_id()) IS NOT NULL) OR (visibility = 'player' AND player_id = (select public.my_valorant_player_id())));
CREATE POLICY "vap insert" ON public.valorant_agent_pool FOR INSERT TO authenticated WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "vap update" ON public.valorant_agent_pool FOR UPDATE TO authenticated USING ((select public.is_coach((select auth.uid())))) WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "vap delete" ON public.valorant_agent_pool FOR DELETE TO authenticated USING ((select public.is_coach((select auth.uid()))));

CREATE POLICY "vev read" ON public.valorant_events FOR SELECT TO authenticated
  USING ((select public.is_coach((select auth.uid()))) OR (visibility = 'team' AND (select public.my_valorant_player_id()) IS NOT NULL) OR (visibility = 'player' AND (select public.my_valorant_player_id()) = ANY(participant_ids)));
CREATE POLICY "vev insert" ON public.valorant_events FOR INSERT TO authenticated WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "vev update" ON public.valorant_events FOR UPDATE TO authenticated USING ((select public.is_coach((select auth.uid())))) WITH CHECK ((select public.is_coach((select auth.uid()))));
CREATE POLICY "vev delete" ON public.valorant_events FOR DELETE TO authenticated USING ((select public.is_coach((select auth.uid()))));

CREATE POLICY "vcn coach" ON public.valorant_coach_notes FOR ALL TO authenticated
  USING ((select public.is_coach((select auth.uid())))) WITH CHECK ((select public.is_coach((select auth.uid()))));

CREATE TRIGGER valorant_players_updated_at BEFORE UPDATE ON public.valorant_players FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER valorant_evaluations_updated_at BEFORE UPDATE ON public.valorant_evaluations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER valorant_agent_pool_updated_at BEFORE UPDATE ON public.valorant_agent_pool FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER valorant_events_updated_at BEFORE UPDATE ON public.valorant_events FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER valorant_coach_notes_updated_at BEFORE UPDATE ON public.valorant_coach_notes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();