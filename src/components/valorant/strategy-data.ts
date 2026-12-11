import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const tacticalBoardsQueryOptions = queryOptions({
  queryKey: ["valorant", "tactical-boards"],
  queryFn: async () => {
    const { data, error } = await supabase.from("valorant_tactical_boards").select("*").order("updated_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
});
export const valorantSettingsQueryOptions = queryOptions({
  queryKey: ["valorant", "team-settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("valorant_team_settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data;
  },
});
