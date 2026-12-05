import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import { useI18n } from "@/i18n";

type Tables = Database["public"]["Tables"];
export type ValTable = "valorant_players" | "valorant_evaluations" | "valorant_agent_pool" | "valorant_events" | "valorant_coach_notes";
export type ValPlayer = Tables["valorant_players"]["Row"];
export type ValEvaluation = Tables["valorant_evaluations"]["Row"];
export type ValAgent = Tables["valorant_agent_pool"]["Row"];
export type ValEvent = Tables["valorant_events"]["Row"];
export type ValNote = Tables["valorant_coach_notes"]["Row"];
export type ValInsert<T extends ValTable> = Tables[T]["Insert"];

const orderBy: Record<ValTable, { column: string; ascending: boolean }> = {
  valorant_players: { column: "nickname", ascending: true },
  valorant_evaluations: { column: "evaluated_at", ascending: false },
  valorant_agent_pool: { column: "rating", ascending: false },
  valorant_events: { column: "starts_at", ascending: true },
  valorant_coach_notes: { column: "updated_at", ascending: false },
};

export function valorantQueryOptions<T extends ValTable>(table: T) {
  return queryOptions({
    queryKey: ["valorant", table],
    queryFn: async (): Promise<Tables[T]["Row"][]> => {
      const order = orderBy[table];
      const { data, error } = await supabase.from(table).select("*").order(order.column, { ascending: order.ascending });
      if (error) throw error;
      return (data ?? []) as Tables[T]["Row"][];
    },
  });
}
export const usePlayers = () => useSuspenseQuery(valorantQueryOptions("valorant_players"));
export const useEvaluations = () => useSuspenseQuery(valorantQueryOptions("valorant_evaluations"));
export const useAgentPool = () => useSuspenseQuery(valorantQueryOptions("valorant_agent_pool"));
export const useEvents = () => useSuspenseQuery(valorantQueryOptions("valorant_events"));
export const useNotes = () => useSuspenseQuery(valorantQueryOptions("valorant_coach_notes"));

/** All writes use the signed-in publishable client; database policies enforce coach access. */
export function useSave<T extends ValTable>(table: T, onDone?: () => void) {
  const qc = useQueryClient();
  const { t } = useI18n();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: ValInsert<T> }) => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError ?? new Error("Unauthenticated");
      const { error } = id
        ? await supabase.from(table).update(values).eq("id", id).select("id").single()
        : await supabase.from(table).insert({ ...values, ...(table === "valorant_evaluations" ? { coach_id: user.id } : { created_by: user.id }) }).select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["valorant"] });
      toast.success(t("common.saved"));
      onDone?.();
    },
    onError: () => toast.error(t("common.error")),
  });
}

export function useVisibilitySave<T extends "valorant_evaluations" | "valorant_agent_pool" | "valorant_events">(table: T) {
  const qc = useQueryClient();
  const { t } = useI18n();
  return useMutation({
    mutationFn: async ({ id, visibility }: { id: string; visibility: Database["public"]["Enums"]["visibility_level"] }) => {
      const { error } = await supabase.from(table).update({ visibility }).eq("id", id).select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["valorant"] }); toast.success(t("common.saved")); },
    onError: () => toast.error(t("common.error")),
  });
}

export function numericScores(scores: Json): Record<string, number> {
  if (!scores || typeof scores !== "object" || Array.isArray(scores)) return {};
  return Object.fromEntries(Object.entries(scores).filter((entry): entry is [string, number] => typeof entry[1] === "number"));
}
export function textComments(comments: Json): Record<string, string> {
  if (!comments || typeof comments !== "object" || Array.isArray(comments)) return {};
  return Object.fromEntries(Object.entries(comments).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
}
export function average(scores: Record<string, number>): number | null {
  const values = Object.values(scores).filter((v) => v >= 1 && v <= 5);
  return values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100 : null;
}
export function localDateInput(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function localDateTimeInput(value: string) {
  const d = new Date(value);
  return `${localDateInput(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
