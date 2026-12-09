import { useState } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/i18n";
import { championsQueryOptions, iconFor } from "@/lib/champions";
import { compositionsQueryOptions, type CompPick } from "@/lib/compositions";
import { ChampionCombobox } from "@/components/operations/ChampionCombobox";
import agents from "@/components/valorant/agents.json";
import type { Tables } from "@/integrations/supabase/types";

type Comp = Tables<"team_compositions">;
const LOL_SLOTS = ["TOP", "JUNGLE", "MID", "ADC", "SUPPORT"];
const VAL_SLOTS = ["1", "2", "3", "4", "5"];
const VAL_MAPS = ["Ascent", "Bind", "Haven", "Split", "Lotus", "Sunset", "Icebox", "Breeze", "Pearl", "Fracture", "Abyss", "Corrode", "Summit"];

function readPicks(v: unknown): CompPick[] {
  return Array.isArray(v) ? v.filter((p): p is CompPick => typeof p === "object" && p !== null && "id" in p && "name" in p && "slot" in p) : [];
}
function pickIcon(game: "lol" | "valorant", id: string, version?: string) {
  return game === "lol" ? iconFor(id, version) : agents.find((a) => a.id === id)?.image ?? "";
}

export function Compositions({ game }: { game: "lol" | "valorant" }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: comps } = useSuspenseQuery(compositionsQueryOptions(game));
  const champs = useQuery({ ...championsQueryOptions, enabled: game === "lol" });
  const [editing, setEditing] = useState<Comp | "new" | null>(null);
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("team_compositions").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["compositions", game] }); toast.success(t("comp.deleted")); },
    onError: () => toast.error(t("comp.error")),
  });
  return <div>
    <div className="mb-4 flex justify-end"><Button size="sm" onClick={() => setEditing("new")}><Plus className="size-4" />{t("comp.new")}</Button></div>
    {comps.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">{t("comp.empty")}</p> :
      <div className="grid gap-3 md:grid-cols-2">{comps.map((c) => <article key={c.id} className="rounded-md border border-border p-4">
        <div className="flex items-start justify-between gap-2"><div className="min-w-0"><h3 className="truncate font-semibold">{c.name}</h3>{c.map && <p className="text-xs text-muted-foreground">{c.map}</p>}</div>
          <div className="flex shrink-0 gap-1"><Button size="icon" variant="ghost" aria-label={t("common.edit")} onClick={() => setEditing(c)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={t("comp.delete")} onClick={() => { if (confirm(t("comp.confirmDelete"))) del.mutate(c.id); }}><Trash2 className="size-4" /></Button></div></div>
        <div className="mt-3 flex flex-wrap gap-2">{readPicks(c.picks).map((p) => <div key={p.slot} className="flex flex-col items-center gap-1 text-center"><img src={pickIcon(game, p.id, champs.data?.version)} alt={p.name} className="size-11 rounded-md border border-border object-cover" loading="lazy" /><span className="w-14 truncate text-[10px] text-muted-foreground">{game === "lol" ? p.slot : p.name}</span></div>)}</div>
        {c.notes && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{c.notes}</p>}
      </article>)}</div>}
    {editing && <CompDialog game={game} comp={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
  </div>;
}

function CompDialog({ game, comp, onClose }: { game: "lol" | "valorant"; comp: Comp | null; onClose: () => void }) {
  const { t } = useI18n();
  const qc = useQueryClient();
  const champs = useQuery({ ...championsQueryOptions, enabled: game === "lol" });
  const slots = game === "lol" ? LOL_SLOTS : VAL_SLOTS;
  const [name, setName] = useState(comp?.name ?? "");
  const [map, setMap] = useState(comp?.map ?? (game === "valorant" ? "Ascent" : ""));
  const [notes, setNotes] = useState(comp?.notes ?? "");
  const [picks, setPicks] = useState<CompPick[]>(readPicks(comp?.picks));
  const setPick = (slot: string, v: { id: string; name: string } | null) => setPicks((ps) => [...ps.filter((p) => p.slot !== slot), ...(v ? [{ slot, ...v }] : [])].sort((a, b) => slots.indexOf(a.slot) - slots.indexOf(b.slot)));
  const save = useMutation({
    mutationFn: async () => {
      const values = { game, name: name.trim(), map: map || null, notes: notes.trim() || null, picks };
      const { error } = comp ? await supabase.from("team_compositions").update(values).eq("id", comp.id) : await supabase.from("team_compositions").insert(values);
      if (error) throw error;
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["compositions", game] }); toast.success(t("comp.saved")); onClose(); },
    onError: () => toast.error(t("comp.error")),
  });
  return <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>{comp ? t("common.edit") : t("comp.new")}</DialogTitle></DialogHeader>
      <div className="space-y-3">
        <label className="block text-sm"><span className="eyebrow mb-1 block">{t("comp.name")}</span><Input value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></label>
        {game === "valorant" && <label className="block text-sm"><span className="eyebrow mb-1 block">{t("board.map")}</span><select className="w-full rounded-md border border-border bg-background px-3 py-2" value={map} onChange={(e) => setMap(e.target.value)}>{VAL_MAPS.map((m) => <option key={m}>{m}</option>)}</select></label>}
        {slots.map((slot) => {
          const cur = picks.find((p) => p.slot === slot) ?? null;
          return <div key={slot} className="grid grid-cols-[80px_minmax(0,1fr)] items-center gap-2"><span className="text-xs font-semibold text-muted-foreground">{game === "lol" ? slot : `${t("comp.agent")} ${slot}`}</span>
            {game === "lol" ? <ChampionCombobox champions={champs.data?.champions ?? []} version={champs.data?.version} value={cur ? { id: cur.id, name: cur.name } : null} onChange={(c) => setPick(slot, c)} />
              : <select className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" value={cur?.id ?? ""} onChange={(e) => { const a = agents.find((x) => x.id === e.target.value); setPick(slot, a ? { id: a.id, name: a.name } : null); }}><option value="">—</option>{agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>}
          </div>;
        })}
        <label className="block text-sm"><span className="eyebrow mb-1 block">{t("comp.notes")}</span><Textarea rows={4} maxLength={3000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      </div>
      <DialogFooter><Button variant="ghost" onClick={onClose}>{t("common.cancel")}</Button><Button disabled={!name.trim() || save.isPending} onClick={() => save.mutate()}>{save.isPending ? t("common.saving") : t("common.save")}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
