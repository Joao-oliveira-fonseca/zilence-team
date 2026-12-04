import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useI18n } from "@/i18n";

type Tables = Database["public"]["Tables"];
export type ValTable = "valorant_players" | "valorant_evaluations" | "valorant_agent_pool" | "valorant_events" | "valorant_coach_notes";
export type ValPlayer = Tables["valorant_players"]["Row"];
export type ValEvaluation = Tables["valorant_evaluations"]["Row"];
export type ValAgent = Tables["valorant_agent_pool"]["Row"];
export type ValEvent = Tables["valorant_events"]["Row"];
export type ValNote = Tables["valorant_coach_notes"]["Row"];

const orderBy: Record<ValTable, { column: string; ascending: boolean }> = {
  valorant_players: { column: "nickname", ascending: true },
  valorant_evaluations: { column: "evaluated_at", ascending: false },
  valorant_agent_pool: { column: "rating", ascending: false },
  valorant_events: { column: "starts_at", ascending: true },
  valorant_coach_notes: { column: "updated_at", ascending: false },
};

function useRows<T>(table: ValTable) {
  return useQuery({
    queryKey: ["valorant", table],
    queryFn: async () => {
      const o = orderBy[table];
      const { data, error } = await supabase.from(table).select("*").order(o.column, { ascending: o.ascending });
      if (error) throw error;
      return (data ?? []) as T[];
    },
  });
}

export const usePlayers = () => useRows<ValPlayer>("valorant_players");
export const useEvaluations = () => useRows<ValEvaluation>("valorant_evaluations");
export const useAgentPool = () => useRows<ValAgent>("valorant_agent_pool");
export const useEvents = () => useRows<ValEvent>("valorant_events");
export const useNotes = () => useRows<ValNote>("valorant_coach_notes");

/** Insert (no id) or update (with id) a row, then refresh every VALORANT list. */
export function useSave(table: ValTable, onDone?: () => void) {
  const qc = useQueryClient();
  const { t } = useI18n();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: Record<string, unknown> }) => {
      const { data: u } = await supabase.auth.getUser();
      const query = id
        ? supabase.from(table).update(values as never).eq("id", id)
        : supabase.from(table).insert({ ...values, ...(table === "valorant_evaluations" ? { coach_id: u.user?.id ?? null } : { created_by: u.user?.id ?? null }) } as never);
      const { error } = await query;
      if (error) throw error;
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["valorant"] }); toast.success(t("common.saved")); onDone?.(); },
    onError: () => toast.error(t("common.error")),
  });
}

export function useRemove(table: ValTable) {
  const qc = useQueryClient();
  const { t } = useI18n();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["valorant"] }),
    onError: () => toast.error(t("common.error")),
  });
}

export function average(scores: unknown): number | null {
  const values = Object.values((scores ?? {}) as Record<string, unknown>).filter((v): v is number => typeof v === "number" && v >= 1 && v <= 5);
  return values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100 : null;
}
