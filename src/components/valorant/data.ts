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

const queries = {
  valorant_players: queryOptions({
    queryKey: ["valorant", "valorant_players"],
    queryFn: async () => {
      const { data, error } = await supabase.from("valorant_players").select("*").order("nickname", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  }),
  valorant_evaluations: queryOptions({
    queryKey: ["valorant", "valorant_evaluations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("valorant_evaluations").select("*").order("evaluated_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  }),
  valorant_agent_pool: queryOptions({
    queryKey: ["valorant", "valorant_agent_pool"],
    queryFn: async () => {
      const { data, error } = await supabase.from("valorant_agent_pool").select("*").order("rating", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  }),
  valorant_events: queryOptions({
    queryKey: ["valorant", "valorant_events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("valorant_events").select("*").order("starts_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  }),
  valorant_coach_notes: queryOptions({
    queryKey: ["valorant", "valorant_coach_notes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("valorant_coach_notes").select("*").order("updated_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  }),
};

export function valorantQueryOptions<T extends ValTable>(table: T) { return queries[table]; }
export const usePlayers = () => useSuspenseQuery(queries.valorant_players);
export const useEvaluations = () => useSuspenseQuery(queries.valorant_evaluations);
export const useAgentPool = () => useSuspenseQuery(queries.valorant_agent_pool);
export const useEvents = () => useSuspenseQuery(queries.valorant_events);
export const useNotes = () => useSuspenseQuery(queries.valorant_coach_notes);

type Writers = { [T in ValTable]: (values: ValInsert<T>, id: string | undefined, userId: string) => Promise<void> };
const writers: Writers = {
  valorant_players: async (values, id, userId) => {
    const { error } = id
      ? await supabase.from("valorant_players").update(values).eq("id", id).select("id").single()
      : await supabase.from("valorant_players").insert({ ...values, created_by: userId }).select("id").single();
    if (error) throw error;
  },
  valorant_evaluations: async (values, id, userId) => {
    const { error } = id
      ? await supabase.from("valorant_evaluations").update(values).eq("id", id).select("id").single()
      : await supabase.from("valorant_evaluations").insert({ ...values, coach_id: userId }).select("id").single();
    if (error) throw error;
  },
  valorant_agent_pool: async (values, id, userId) => {
    const { error } = id
      ? await supabase.from("valorant_agent_pool").update(values).eq("id", id).select("id").single()
      : await supabase.from("valorant_agent_pool").insert({ ...values, created_by: userId }).select("id").single();
    if (error) throw error;
  },
  valorant_events: async (values, id, userId) => {
    const { error } = id
      ? await supabase.from("valorant_events").update(values).eq("id", id).select("id").single()
      : await supabase.from("valorant_events").insert({ ...values, created_by: userId }).select("id").single();
    if (error) throw error;
  },
  valorant_coach_notes: async (values, id, userId) => {
    const { error } = id
      ? await supabase.from("valorant_coach_notes").update(values).eq("id", id).select("id").single()
      : await supabase.from("valorant_coach_notes").insert({ ...values, created_by: userId }).select("id").single();
    if (error) throw error;
  },
};

/** Typed table adapters keep all reads/writes on the existing RLS-protected client. */
export function useSave<T extends ValTable>(table: T, onDone?: () => void) {
  const qc = useQueryClient();
  const { t } = useI18n();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: ValInsert<T> }) => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) throw error ?? new Error("Unauthenticated");
      await writers[table](values, id, user.id);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["valorant"] });
      toast.success(t("common.saved"));
      onDone?.();
    },
    onError: () => toast.error(t("common.error")),
  });
}

/** Return one affected row so a denied/missing deletion is never reported as successful. */
const deleters: Record<ValTable, (id: string) => Promise<void>> = {
  valorant_players: async (id) => {
    const { error } = await supabase.from("valorant_players").delete().eq("id", id).select("id").single();
    if (error) throw error;
  },
  valorant_evaluations: async (id) => {
    const { error } = await supabase.from("valorant_evaluations").delete().eq("id", id).select("id").single();
    if (error) throw error;
  },
  valorant_agent_pool: async (id) => {
    const { error } = await supabase.from("valorant_agent_pool").delete().eq("id", id).select("id").single();
    if (error) throw error;
  },
  valorant_events: async (id) => {
    const { error } = await supabase.from("valorant_events").delete().eq("id", id).select("id").single();
    if (error) throw error;
  },
  valorant_coach_notes: async (id) => {
    const { error } = await supabase.from("valorant_coach_notes").delete().eq("id", id).select("id").single();
    if (error) throw error;
  },
};
export function useDelete(table: ValTable, onDone?: () => void) {
  const qc = useQueryClient();
  const { t } = useI18n();
  return useMutation({
    mutationFn: (id: string) => deleters[table](id),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["valorant"] }); toast.success(t("val.deleted")); onDone?.(); },
    onError: () => toast.error(t("common.error")),
  });
}

type SharedTable = "valorant_evaluations" | "valorant_agent_pool" | "valorant_events";
type Visibility = Database["public"]["Enums"]["visibility_level"];
const visibilityWriters: Record<SharedTable, (id: string, visibility: Visibility) => Promise<void>> = {
  valorant_evaluations: async (id, visibility) => {
    const { error } = await supabase.from("valorant_evaluations").update({ visibility }).eq("id", id).select("id").single();
    if (error) throw error;
  },
  valorant_agent_pool: async (id, visibility) => {
    const { error } = await supabase.from("valorant_agent_pool").update({ visibility }).eq("id", id).select("id").single();
    if (error) throw error;
  },
  valorant_events: async (id, visibility) => {
    const { error } = await supabase.from("valorant_events").update({ visibility }).eq("id", id).select("id").single();
    if (error) throw error;
  },
};
export function useVisibilitySave(table: SharedTable) {
  const qc = useQueryClient();
  const { t } = useI18n();
  return useMutation({
    mutationFn: ({ id, visibility }: { id: string; visibility: Visibility }) => visibilityWriters[table](id, visibility),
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
