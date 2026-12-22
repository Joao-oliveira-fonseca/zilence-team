import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { valorantSettingsQueryOptions } from "./strategy-data";
import { TeamMembers } from "@/components/team/TeamMembers";
import { TeamAuditLog } from "@/components/team/TeamAuditLog";
import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/Page";
import { ListFeedback } from "@/components/common/ListFeedback";
import { useI18n } from "@/i18n";
import { memberQueryOptions } from "@/lib/member";
import { AddButton, Choice, DraftDialog, Field, PlayerChoice, Subviews } from "./shared";
import { useAgentPool, useEvaluations, useEvents, useNotes, usePlayers, useSave, useDelete, useVisibilitySave, type ValNote, type ValTable } from "./data";

export function NotesScreen() {
  const { t } = useI18n();
  const { data: notes } = useNotes();
  const { data: players } = usePlayers();
  const [editing, setEditing] = useState<ValNote | "new" | null>(null);
  const [query, setQuery] = useState("");
  const filtered = notes.filter((n) => `${n.title} ${n.content}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <><p className="mb-4 rounded-md border border-primary/25 bg-primary-soft p-3 text-xs text-muted-foreground">{t("notes.privateHint")}</p><div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap"><AddButton label="val.addNote" onClick={() => setEditing("new")} /><Input className="sm:max-w-xs" aria-label={t("notes.search")} placeholder={t("notes.search")} value={query} onChange={(e) => setQuery(e.target.value)} /></div><div className="mt-4"><ListFeedback shown={filtered.length} total={notes.length} filtered={Boolean(query)} onClear={() => setQuery("")} /></div>{filtered.length ? <div className="mt-5 divide-y divide-border">{filtered.map((n) => <section key={n.id} className="py-4"><div className="flex flex-wrap items-start gap-3"><div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{n.title}</h3><p className="mt-1 text-xs text-muted-foreground">{players.find((p) => p.id === n.player_id)?.nickname ?? t("common.none")} · {n.author_name}</p></div><Badge variant="soft">{t("val.private")}</Badge><Button variant="outline" size="sm" onClick={() => setEditing(n)}>{t("common.edit")}</Button></div><p className="mt-3 whitespace-pre-wrap break-words text-sm">{n.content}</p></section>)}</div> : <EmptyState text={t(notes.length ? "list.noMatches" : "val.noRecords")} />}{editing && <NoteEditor key={editing === "new" ? "new" : editing.id} note={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}</>;
}

function NoteEditor({ note, onClose }: { note: ValNote | null; onClose: () => void }) {
  const { t } = useI18n();
  const { data: member } = useSuspenseQuery(memberQueryOptions);
  const [player, setPlayer] = useState(note?.player_id ?? "none");
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const save = useSave("valorant_coach_notes", onClose);
  const deletion = useDelete("valorant_coach_notes", onClose);
  return <DraftDialog title={t(note ? "common.edit" : "val.addNote")} open onOpenChange={(o) => { if (!o && !save.isPending && !deletion.isPending) onClose(); }} saving={save.isPending || deletion.isPending} {...(note ? { onDelete: () => { if (confirm(t("val.confirmDeleteRecord"))) deletion.mutate(note.id); } } : {})} onSave={() => {
    if (!title.trim()) return;
    save.mutate({ ...(note ? { id: note.id } : {}), values: { title: title.trim(), content, player_id: player === "none" ? null : player, author_name: note?.author_name ?? member?.profile?.display_name ?? member?.email ?? "" } });
  }}><Badge variant="soft">{t("val.private")}</Badge><PlayerChoice value={player} onChange={setPlayer} allowNone /><Field label="notes.title"><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></Field><Field label="notes.content"><Textarea rows={6} value={content} onChange={(e) => setContent(e.target.value)} /></Field></DraftDialog>;
}

type SharedTable = Extract<ValTable, "valorant_evaluations" | "valorant_agent_pool" | "valorant_events">;
type SharedRow = { id: string; table: SharedTable; title: string; playerId: string | null; visibility: "private" | "player" | "team"; updated: string };
export function VisibilityScreen() {
  const { t, locale } = useI18n();
  const { data: players } = usePlayers();
  const { data: evals } = useEvaluations();
  const { data: pools } = useAgentPool();
  const { data: events } = useEvents();
  const [category, setCategory] = useState("all");
  const rows: SharedRow[] = [
    ...evals.map((e): SharedRow => ({ id: e.id, table: "valorant_evaluations", title: `${t("val.evaluations")} · ${new Date(e.evaluated_at).toLocaleDateString(locale)}`, playerId: e.player_id, visibility: e.visibility, updated: e.updated_at })),
    ...pools.map((p): SharedRow => ({ id: p.id, table: "valorant_agent_pool", title: p.agent_name, playerId: p.player_id, visibility: p.visibility, updated: p.updated_at })),
    ...events.map((e): SharedRow => ({ id: e.id, table: "valorant_events", title: e.title, playerId: null, visibility: e.visibility, updated: e.updated_at })),
  ];
  const categoryLabels = { valorant_evaluations: "val.evaluations", valorant_agent_pool: "val.pool", valorant_events: "val.calendar" } as const;
  const filtered = rows.filter((r) => category === "all" || category === r.table);
  return <><Choice label="vis.category" value={category} onChange={setCategory} options={[{ value: "all", label: t("common.all") }, ...Object.entries(categoryLabels).map(([value, label]) => ({ value, label: t(label) }))]} /><div className="mt-5 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-border text-xs text-muted-foreground"><tr>{(["vis.content", "vis.category", "vis.player.col", "vis.level", "vis.updated"] as const).map((key) => <th key={key} className="whitespace-nowrap px-3 py-3 font-medium">{t(key)}</th>)}</tr></thead><tbody>{filtered.map((r) => <tr key={`${r.table}-${r.id}`} className="border-b border-border"><td className="max-w-64 break-words px-3 py-3">{r.title}</td><td className="whitespace-nowrap px-3 py-3">{t(categoryLabels[r.table])}</td><td className="px-3 py-3">{players.find((p) => p.id === r.playerId)?.nickname ?? "—"}</td><td className="min-w-44 px-3 py-3"><VisibilityChoice row={r} /></td><td className="whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">{new Date(r.updated).toLocaleDateString(locale)}</td></tr>)}{!filtered.length && <tr><td colSpan={5}><EmptyState text={t("val.noRecords")} /></td></tr>}</tbody></table></div></>;
}

function VisibilityChoice({ row }: { row: SharedRow }) {
  const { t } = useI18n();
  const save = useVisibilitySave(row.table);
  return <Choice label="vis.level" value={row.visibility} disabled={save.isPending} onChange={(v) => { const visibility = (["private", "player", "team"] as const).find((x) => x === v); if (visibility) save.mutate({ id: row.id, visibility }); }} options={(["private", "player", "team"] as const).map((v) => ({ value: v, label: t(`vis.${v}`) }))} />;
}

export function TeamScreen() {
  const { t } = useI18n();
  return <Subviews items={[
    { id: "identity", label: "team.identity", content: <TeamSettings /> },
    { id: "members", label: "team.membersAndPermissions", content: <TeamMembers /> },
    { id: "audit", label: "team.audit", content: <TeamAuditLog /> },
  ]} />;
}

export function TeamSettings() {
  const { t } = useI18n();
  const qc = useQueryClient();
  const { data: settings } = useSuspenseQuery(valorantSettingsQueryOptions);
  const [name, setName] = useState(settings.name);
  const [slogan, setSlogan] = useState(settings.slogan);
  const [logo, setLogo] = useState(settings.logo_url ?? "");
  const [about, setAbout] = useState(settings.about ?? "");
  const save = useMutation({
    mutationFn: async () => {
      const url = logo.trim();
      if (url && !/^https?:\/\//i.test(url)) throw new Error("invalid_logo_url");
      const { error } = await supabase.from("valorant_team_settings").update({ name: name.trim(), slogan: slogan.trim(), logo_url: url || null, about: about.trim() || null }).eq("id", 1).select("id").single();
      if (error) throw error;
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["valorant", "team-settings"] }); toast.success(t("team.saved")); },
    onError: (error: Error) => toast.error(t(error.message === "invalid_logo_url" ? "team.invalidLogoUrl" : "common.error")),
  });
  return <form className="max-w-2xl space-y-5" onSubmit={(event) => { event.preventDefault(); if (name.trim() && !save.isPending) save.mutate(); }}>
    <p className="text-sm text-muted-foreground">{t("val.settingsHint")}</p>
    <fieldset disabled={save.isPending} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2"><Field label="team.name"><Input required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label="team.game"><Input value="VALORANT" readOnly /></Field></div>
      <Field label="team.slogan"><Input maxLength={120} value={slogan} onChange={(e) => setSlogan(e.target.value)} /></Field>
      <Field label="team.logoUrl"><Input type="url" value={logo} onChange={(e) => setLogo(e.target.value)} /></Field>
      <Field label="team.about"><Textarea rows={5} maxLength={5000} value={about} onChange={(e) => setAbout(e.target.value)} /></Field>
      <Button disabled={save.isPending || !name.trim()} type="submit">{t("common.save")}</Button>
    </fieldset>
  </form>;
}
