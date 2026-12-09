import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type CompPick = { slot: string; id: string; name: string };
export const compositionsQueryOptions = (game: "lol" | "valorant") => queryOptions({
  queryKey: ["compositions", game],
  queryFn: async () => {
    const { data, error } = await supabase.from("team_compositions").select("*").eq("game", game).order("updated_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});
