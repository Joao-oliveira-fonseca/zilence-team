import { useCallback, useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TacticalBoard } from "@/components/tactics/TacticalBoard";
import { emptyBoard, readBoard, type BoardDocument } from "@/components/tactics/board-model";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useI18n } from "@/i18n";
import { tacticalBoardsQueryOptions } from "./strategy-data";
import { Field } from "./shared";

type BoardRow = Tables<"valorant_tactical_boards">;
export function SavedTacticalBoards() {
  const { t } = useI18n();
  const { data: boards } = useSuspenseQuery(tacticalBoardsQueryOptions);
  const [selected, setSelected] = useState<BoardRow | null>(null);
  const [generation, setGeneration] = useState(0);
  const [dirty, setDirty] = useState(false);
  const load = (row: BoardRow | null) => {
    if (dirty && !confirm(t("val.discardBoard"))) return;
    setSelected(row); setGeneration((n) => n + 1); setDirty(false);
  };
  return <div className="space-y-4">
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-0 flex-1 text-sm"><span className="mb-1 block">{t("val.savedBoards")}</span>
        <select className="w-full rounded-md border border-border bg-background px-3 py-2" value={selected?.id ?? "new"} onChange={(e) => load(boards.find((b) => b.id === e.target.value) ?? null)}>
          <option value="new">{t("val.newBoard")}</option>
          {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </label>
      <Button variant="outline" onClick={() => load(null)}>{t("val.newBoard")}</Button>
    </div>
    <BoardEditor key={generation} row={selected} onDirty={setDirty} onSaved={(row) => { setSelected(row); setDirty(false); }} onDeleted={() => { setSelected(null); setGeneration((n) => n + 1); setDirty(false); }} />
    <p className="text-xs text-muted-foreground">{t("val.boardPrivate")}</p>
  </div>;
}
function BoardEditor({ row, onDirty, onSaved, onDeleted }: { row: BoardRow | null; onDirty: (dirty: boolean) => void; onSaved: (row: BoardRow) => void; onDeleted: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const [initial] = useState(() => {
    try { return row ? readBoard(row.document, row.map_id) : emptyBoard(); } catch { return null; }
  });
  const [name, setName] = useState(row?.name ?? "");
  const [notes, setNotes] = useState(row?.notes ?? "");
  const [doc, setDoc] = useState<BoardDocument>(initial ?? emptyBoard());
  const [baseline, setBaseline] = useState(JSON.stringify({ name: row?.name ?? "", notes: row?.notes ?? "", doc: initial ?? emptyBoard() }));
  const dirty = JSON.stringify({ name, notes, doc }) !== baseline;
  const changed = useCallback((next: BoardDocument) => {
    setDoc(next); onDirty(JSON.stringify({ name, notes, doc: next }) !== baseline);
  }, [name, notes, baseline, onDirty]);
  const save = useMutation({
    mutationFn: async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError ?? new Error("Unauthenticated");
      const values = { name: name.trim(), notes, map_id: doc.mapId, document: doc };
      const result = row
        ? await supabase.from("valorant_tactical_boards").update(values).eq("id", row.id).select("*").single()
        : await supabase.from("valorant_tactical_boards").insert({ ...values, created_by: user.id }).select("*").single();
      if (result.error) throw result.error;
      return result.data;
    },
    onSuccess: async (saved) => {
      await qc.invalidateQueries({ queryKey: ["valorant", "tactical-boards"] });
      setName(saved.name); setBaseline(JSON.stringify({ name: saved.name, notes, doc })); onDirty(false); onSaved(saved); toast.success(t("val.boardSaved"));
    },
    onError: () => toast.error(t("common.error")),
  });
  const deletion = useMutation({
    mutationFn: async () => {
      if (!row) throw new Error("missing_board");
      const { error } = await supabase.from("valorant_tactical_boards").delete().eq("id", row.id).select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["valorant", "tactical-boards"] }); onDeleted(); toast.success(t("val.deleted")); },
    onError: () => toast.error(t("common.error")),
  });
  if (!initial) return <p role="alert">{t("val.boardLoadError")}</p>;
  const busy = save.isPending || deletion.isPending;
  return <div className="space-y-4">
    <fieldset disabled={busy} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="val.boardName"><Input required maxLength={120} value={name} onChange={(e) => { setName(e.target.value); onDirty(true); }} /></Field>
        <Field label="val.boardNotes"><Textarea maxLength={10000} rows={2} value={notes} onChange={(e) => { setNotes(e.target.value); onDirty(true); }} /></Field>
      </div>
      <TacticalBoard game="valorant" initialDocument={initial} onChange={changed} />
    </fieldset>
    <div className="flex flex-wrap items-center gap-3">
      <Button disabled={busy || !name.trim() || (!dirty && !!row)} onClick={() => save.mutate()}>{t("common.save")}</Button>
      {row && <Button variant="outline" disabled={busy} onClick={() => { if (confirm(t("val.confirmDeleteRecord"))) deletion.mutate(); }}>{t("common.delete")}</Button>}
      {dirty && <span className="text-xs text-primary">{t("val.boardUnsaved")}</span>}
    </div>
  </div>;
}
