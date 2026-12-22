import { InviteDialog } from "@/components/players/AccountDialogs";
import { StarLegend } from "@/components/common/StarLegend";
import { ListFeedback } from "@/components/common/ListFeedback";
import { EvaluationHighlights } from "@/components/common/EvaluationHighlights";
import { latestPlayerEvaluations } from "@/lib/evaluation-highlights";
import { useState } from "react";
import { Star, UserRound } from "lucide-react";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { profilesQueryOptions, userRolesQueryOptions } from "@/lib/queries";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { EmptyState, StatCard } from "@/components/common/Page";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { memberQueryOptions } from "@/lib/member";
import { AddButton, Band, categories, Choice, DraftDialog, Field, PlayerChoice, roles, Subviews } from "./shared";
import { average, localDateInput, numericScores, textComments, useAgentPool, useEvaluations, useEvents, useNotes, usePlayers, useSave, useDelete, type ValEvaluation, type ValInsert, type ValPlayer } from "./data";

export function Roster() {
  const { t } = useI18n();
  const { data: players } = usePlayers();
  const starters = players.filter((p) => p.roster_slot === "starter" && p.status !== "inactive");
  const reserves = players.filter((p) => p.roster_slot === "reserve" && p.status !== "inactive");
  const card = (p: ValPlayer) => <div key={p.id} className="min-w-0 rounded-md border border-border p-4"><UserRound className="mb-3 size-6 text-muted-foreground" /><p className="break-words font-semibold">{p.nickname}</p><p className="mt-1 text-xs text-muted-foreground">{t(`val.role.${p.main_role}`)}</p>{p.is_igl && <Badge variant="soft" className="mt-2">IGL</Badge>}</div>;
  return <><div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{starters.map(card)}{Array.from({ length: Math.max(0, 5 - starters.length) }, (_, i) => <div key={`empty-${i}`} className="rounded-md border border-dashed border-border p-4"><p className="eyebrow">{t("val.slot", { n: starters.length + i + 1 })}</p><UserRound className="my-6 size-8 text-muted-foreground/40" /><p className="text-xs text-muted-foreground">—</p></div>)}</div><Band title="val.reserves">{reserves.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{reserves.map(card)}</div> : <EmptyState text={t("val.noPlayers")} />}</Band></>;
}

export function PlayersScreen() {
  const { t } = useI18n();
  const { data: players } = usePlayers();
  const [editing, setEditing] = useState<ValPlayer | "new" | null>(null);
  const [inviting, setInviting] = useState<ValPlayer | null>(null);
  const [profile, setProfile] = useState<ValPlayer | null>(null);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const filtered = players.filter((p) => p.nickname.toLocaleLowerCase().includes(query.toLocaleLowerCase()) && (role === "all" || p.main_role === role));
  return <>
    <div className="mb-5"><AddButton label="players.add" onClick={() => setEditing("new")} /></div>
    <Subviews items={[
      { id: "players", label: "nav.players", content: <><div className="mb-4 grid gap-3 sm:grid-cols-[1fr_220px]"><Input aria-label={t("common.search")} placeholder={t("players.searchPlaceholder")} value={query} onChange={(e) => setQuery(e.target.value)} /><Choice label="val.role" value={role} onChange={setRole} options={[{ value: "all", label: t("common.all") }, ...roles.map((r) => ({ value: r, label: t(`val.role.${r}`) }))]} /></div><ListFeedback shown={filtered.length} total={players.length} filtered={Boolean(query) || role !== "all"} onClear={() => { setQuery(""); setRole("all"); }} />{filtered.length ? <div className="divide-y divide-border">{filtered.map((p) => <div key={p.id} className="flex flex-wrap items-center gap-3 py-4"><div className="min-w-0 flex-1"><p className="break-words font-semibold">{p.nickname} {p.is_igl && <Badge variant="soft">IGL</Badge>}</p><p className="mt-1 text-xs text-muted-foreground">{t(`val.role.${p.main_role}`)} · {t(`status.${p.status}`)} · {t(p.roster_slot === "reserve" ? "val.reserves" : "val.starter")}</p></div><Button variant="outline" size="sm" onClick={() => setProfile(p)}>{t("val.previewPlayer")}</Button><Button variant="ghost" size="sm" onClick={() => setEditing(p)}>{t("common.edit")}</Button>{!p.user_id && <Button variant="outline" size="sm" onClick={() => setInviting(p)}>{t("players.invite")}</Button>}</div>)}</div> : <EmptyState text={t(players.length ? "list.noMatches" : "val.noPlayers")} />}</> },
      { id: "roster", label: "val.roster", content: <Roster /> },
    ]} />
    {inviting && <InviteDialog game="valorant" player={inviting} onOpenChange={(open) => { if (!open) setInviting(null); }} />}
    {editing && <PlayerEditor key={editing === "new" ? "new" : editing.id} player={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    {profile && <PlayerProfile player={players.find((p) => p.id === profile.id) ?? profile} onClose={() => setProfile(null)} />}
  </>;
}

function PlayerEditor({ player, onClose }: { player: ValPlayer | null; onClose: () => void }) {
  const { t } = useI18n();
  const [values, setValues] = useState<ValInsert<"valorant_players">>({ user_id: player?.user_id ?? null, nickname: player?.nickname ?? "", real_name: player?.real_name ?? "", avatar_url: player?.avatar_url ?? "", main_role: player?.main_role ?? "flex", secondary_role: player?.secondary_role ?? null, is_igl: player?.is_igl ?? false, roster_slot: player?.roster_slot ?? "starter", rank: player?.rank ?? "", region: player?.region ?? "", description: player?.description ?? "", status: player?.status ?? "active" });
  const save = useSave("valorant_players", onClose);
  const deletion = useDelete("valorant_players", onClose);
  const profiles = useQuery(profilesQueryOptions);
  const roleRows = useQuery(userRolesQueryOptions);
  const { data: allPlayers } = usePlayers();
  const playerIds = new Set((roleRows.data ?? []).filter((r) => r.role === "player").map((r) => r.user_id));
  const taken = new Set(allPlayers.filter((p) => p.id !== player?.id && p.user_id).map((p) => p.user_id));
  const accounts = (profiles.data ?? []).filter((p) => playerIds.has(p.id) && !taken.has(p.id));
  return <DraftDialog title={t(player ? "common.edit" : "players.createTitle")} open onOpenChange={(o) => { if (!o && !save.isPending && !deletion.isPending) onClose(); }} saving={save.isPending || deletion.isPending} {...(player ? { onDelete: () => { if (confirm(t("val.confirmDeletePlayer"))) deletion.mutate(player.id); } } : {})} onSave={() => {
    if (!values.nickname.trim()) return;
    const clean = { ...values, nickname: values.nickname.trim(), avatar_url: values.avatar_url?.trim() || null };
    save.mutate({ ...(player ? { id: player.id } : {}), values: clean });
  }}>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="players.nickname"><Input required maxLength={100} value={values.nickname} onChange={(e) => setValues({ ...values, nickname: e.target.value })} /></Field>
      <Field label="players.realName"><Input value={values.real_name ?? ""} onChange={(e) => setValues({ ...values, real_name: e.target.value })} /></Field>
      <Field label="players.avatar"><Input type="url" value={values.avatar_url ?? ""} onChange={(e) => setValues({ ...values, avatar_url: e.target.value })} /></Field>
      <Choice label="val.role" value={values.main_role ?? "flex"} onChange={(v) => { const r = roles.find((x) => x === v); if (r) setValues({ ...values, main_role: r }); }} options={roles.map((r) => ({ value: r, label: t(`val.role.${r}`) }))} />
      <Choice label="val.secondaryRole" value={values.secondary_role ?? "none"} onChange={(v) => setValues({ ...values, secondary_role: roles.find((r) => r === v) ?? null })} options={[{ value: "none", label: t("common.none") }, ...roles.map((r) => ({ value: r, label: t(`val.role.${r}`) }))]} />
      <Choice label="players.status" value={values.status ?? "active"} onChange={(v) => { const status = (["active", "substitute", "trial", "inactive"] as const).find((s) => s === v); if (status) setValues({ ...values, status }); }} options={(["active", "substitute", "trial", "inactive"] as const).map((s) => ({ value: s, label: t(`status.${s}`) }))} />
      <Choice label="val.roster" value={values.roster_slot ?? "starter"} onChange={(v) => setValues({ ...values, roster_slot: v === "reserve" ? "reserve" : "starter" })} options={[{ value: "starter", label: t("val.starter") }, { value: "reserve", label: t("val.reserves") }]} />
      <Field label="val.rank"><Input value={values.rank ?? ""} onChange={(e) => setValues({ ...values, rank: e.target.value })} /></Field>
      <Field label="players.region"><Input value={values.region ?? ""} onChange={(e) => setValues({ ...values, region: e.target.value })} /></Field>
      <Choice label="val.linkedAccount" value={values.user_id ?? "none"} onChange={(v) => setValues({ ...values, user_id: v === "none" ? null : v })} options={[{ value: "none", label: t("common.none") }, ...accounts.map((a) => ({ value: a.id, label: a.display_name ?? a.email ?? a.id }))]} />
    </div>
    <label className="flex items-center justify-between gap-3 border-y border-border py-3 text-sm">{t("val.igl")}<Switch checked={values.is_igl ?? false} onCheckedChange={(is_igl) => setValues({ ...values, is_igl })} /></label>
    <Field label="players.description"><Textarea value={values.description ?? ""} onChange={(e) => setValues({ ...values, description: e.target.value })} /></Field>
  </DraftDialog>;
}

function PlayerProfile({ player, onClose }: { player: ValPlayer; onClose: () => void }) {
  const { t } = useI18n();
  const { data: pools } = useAgentPool();
  const { data: evals } = useEvaluations();
  const { data: notes } = useNotes();
  const ownEvals = evals.filter((e) => e.player_id === player.id);
  return <DraftDialog title={player.nickname} open onOpenChange={(o) => { if (!o) onClose(); }}><Subviews items={[
    { id: "overview", label: "players.tabOverview", content: <div className="space-y-3"><p>{player.real_name}</p><p>{t(`val.role.${player.main_role}`)} · {player.rank ?? "—"} · {t(`status.${player.status}`)}</p>{player.is_igl && <Badge variant="soft">IGL</Badge>}<p className="whitespace-pre-wrap break-words">{player.description}</p></div> },
    { id: "agents", label: "val.agents", content: <div className="divide-y divide-border">{pools.filter((p) => p.player_id === player.id).map((p) => <p key={p.id} className="py-3">{p.agent_name} · {p.rating}/5<br /><span className="text-sm text-muted-foreground whitespace-pre-wrap">{p.comment}</span></p>)}</div> },
    { id: "evaluations", label: "val.evaluations", content: <EvaluationList evaluations={ownEvals} /> },
    { id: "notes", label: "val.notes", content: <div className="divide-y divide-border">{notes.filter((n) => n.player_id === player.id).map((n) => <div key={n.id} className="py-3"><p className="font-semibold">{n.title}</p><p className="whitespace-pre-wrap break-words text-sm">{n.content}</p></div>)}</div> },
  ]} /></DraftDialog>;
}

export function EvaluationList({ evaluations, onSelect }: { evaluations: ValEvaluation[]; onSelect?: (e: ValEvaluation) => void }) {
  const { t, locale } = useI18n();
  const { data: players } = usePlayers();
  if (!evaluations.length) return <EmptyState text={t("val.noEvaluations")} />;
  return <div className="divide-y divide-border">{evaluations.map((e) => {
    const scores = numericScores(e.scores), comments = textComments(e.comments);
    return <article key={e.id} className="py-3"><div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:flex"><div className="min-w-0 flex-1"><p className="break-words font-medium">{players.find((p) => p.id === e.player_id)?.nickname ?? "—"}</p><p className="text-xs text-muted-foreground">{new Date(e.evaluated_at).toLocaleDateString(locale)} · {e.coach_name ?? "—"}</p></div><Badge variant="soft">{e.overall ?? "—"}/5</Badge>{onSelect && <Button className="col-span-2 sm:shrink-0" variant="outline" size="sm" onClick={() => onSelect(e)}>{t("common.edit")}</Button>}</div><details className="mt-3 rounded-md border border-border bg-surface"><summary className="cursor-pointer px-3 py-2 text-sm font-medium text-primary">{t("eval.details")}</summary><div className="grid gap-3 border-t border-border p-3 sm:grid-cols-2">{categories.map((category) => <section key={category} className="min-w-0"><div className="flex items-start justify-between gap-2"><h4 className="text-sm font-semibold">{t(`val.cat.${category}`)}</h4><span className="shrink-0 text-xs text-muted-foreground">{scores[category] === undefined ? t("eval.unscored") : `${scores[category]}/5`}</span></div><p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{comments[category] || t("eval.noComments")}</p></section>)}</div></details></article>;
  })}</div>;
}

function EvaluationEditor({ evaluation, onClose }: { evaluation: ValEvaluation | null; onClose: () => void }) {
  const { t } = useI18n();
  const { data: member } = useSuspenseQuery(memberQueryOptions);
  const [playerId, setPlayerId] = useState(evaluation?.player_id ?? "");
  const [date, setDate] = useState(evaluation ? localDateInput(new Date(evaluation.evaluated_at)) : localDateInput(new Date()));
  const [scores, setScores] = useState<Record<string, number>>(evaluation ? numericScores(evaluation.scores) : {});
  const [comments, setComments] = useState<Record<string, string>>(evaluation ? textComments(evaluation.comments) : {});
  const save = useSave("valorant_evaluations", onClose);
  const deletion = useDelete("valorant_evaluations", onClose);
  return <DraftDialog title={t(evaluation ? "common.edit" : "eval.new")} open onOpenChange={(o) => { if (!o && !save.isPending && !deletion.isPending) onClose(); }} saving={save.isPending || deletion.isPending} {...(evaluation ? { onDelete: () => { if (confirm(t("val.confirmDeleteRecord"))) deletion.mutate(evaluation.id); } } : {})} onSave={() => {
    if (!playerId) { toast.error(t("val.selectPlayer")); return; }
    const overall = average(scores);
    if (overall === null) { toast.error(t("eval.needScore")); return; }
    save.mutate({ ...(evaluation ? { id: evaluation.id } : {}), values: { player_id: playerId, evaluated_at: new Date(`${date}T12:00:00`).toISOString(), scores, comments, overall, coach_name: evaluation?.coach_name ?? member?.profile?.display_name ?? member?.email ?? "" } });
  }}>
    <div className="grid gap-4 sm:grid-cols-2"><PlayerChoice value={playerId} onChange={setPlayerId} /><Field label="eval.date"><Input required type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field></div>
    <StarLegend />
    {categories.map((category) => <section key={category} className="border-t border-border pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-xl font-semibold">{t(`val.cat.${category}`)}</h3><div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label={t(`val.cat.${category}`)}>{[1, 2, 3, 4, 5].map((n) => <Button key={n} type="button" variant="ghost" size="icon" role="radio" aria-checked={scores[category] === n} aria-label={`${t(`val.cat.${category}`)} ${n}`} onClick={() => setScores({ ...scores, [category]: n })}><Star className={cn("size-5", (scores[category] ?? 0) >= n ? "fill-primary text-primary" : "text-muted-foreground/40")} /></Button>)}<Button type="button" variant="ghost" size="sm" onClick={() => setScores((old) => { const next = { ...old }; delete next[category]; return next; })}>{t("val.clearScore")}</Button></div></div><ul className="my-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">{t(`val.criteria.${category}`).split(";").map((c) => <li key={c}>{c}</li>)}</ul><Field label="eval.comments"><Textarea rows={2} value={comments[category] ?? ""} onChange={(e) => setComments({ ...comments, [category]: e.target.value })} /></Field></section>)}
    <p className="font-semibold">{t("eval.overall")}: {average(scores) ?? "—"}/5</p>
  </DraftDialog>;
}

export function EvaluationScreen() {
  const { t } = useI18n();
  const { data: evaluations } = useEvaluations();
  const { data: players } = usePlayers();
  const [editing, setEditing] = useState<ValEvaluation | "new" | null>(null);
  return <><AddButton label="eval.new" onClick={() => setEditing("new")} /><div className="mt-5"><Subviews items={[
    { id: "evaluations", label: "val.evaluations", content: <><div className="mb-5 space-y-3">{latestPlayerEvaluations(evaluations).map((e) => <EvaluationHighlights key={e.id} name={players.find((p) => p.id === e.player_id)?.nickname ?? "—"} date={e.evaluated_at} metrics={categories.map((c) => ({ id: c, label: t(`val.cat.${c}`), score: numericScores(e.scores)[c], comment: textComments(e.comments)[c] ?? "" }))} />)}</div><EvaluationList evaluations={evaluations} onSelect={setEditing} /></> },
    { id: "performance", label: "val.performance", content: <><div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{categories.map((c) => { const values = evaluations.map((e) => numericScores(e.scores)[c]).filter((v): v is number => typeof v === "number"); return <StatCard key={c} label={t(`val.cat.${c}`)} value={values.length ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : "—"} />; })}</div><Band title="eval.evolution"><EvaluationList evaluations={evaluations} onSelect={setEditing} /></Band></> },
    { id: "reports", label: "val.reports", content: <EvaluationList evaluations={evaluations} onSelect={setEditing} /> },
  ]} /></div>{editing && <EvaluationEditor key={editing === "new" ? "new" : editing.id} evaluation={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}</>;
}

export function OverviewScreen({ onPlayers }: { onPlayers: () => void }) {
  const { t, locale } = useI18n();
  const { data: players } = usePlayers();
  const { data: evals } = useEvaluations();
  const { data: events } = useEvents();
  const latest = new Map<string, number>();
  for (const e of evals) if (e.overall !== null && !latest.has(e.player_id)) latest.set(e.player_id, e.overall);
  const teamAverage = latest.size ? ([...latest.values()].reduce((a, b) => a + b, 0) / latest.size).toFixed(2) : "—";
  const upcoming = events.filter((e) => new Date(e.starts_at).getTime() >= Date.now());
  return <><div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><StatCard label={t("overview.kpiActive")} value={players.filter((p) => p.status === "active").length} accent /><StatCard label={t("val.reserves")} value={players.filter((p) => p.roster_slot === "reserve").length} /><StatCard label={t("overview.kpiAverage")} value={teamAverage} /><StatCard label={t("overview.kpiEvents")} value={upcoming.length} /></div><Band title="val.roster" action={<Button variant="outline" size="sm" onClick={onPlayers}>{t("nav.players")}</Button>}><Roster /></Band><div className="grid gap-6 lg:grid-cols-2"><Band title="overview.upcoming">{upcoming.length ? upcoming.slice(0, 5).map((e) => <div key={e.id} className="border-b border-border py-3"><p className="break-words font-medium">{e.title}</p><p className="text-xs text-muted-foreground">{new Date(e.starts_at).toLocaleString(locale)}</p></div>) : <EmptyState text={t("val.noRecords")} />}</Band><Band title="overview.recentEvals"><EvaluationList evaluations={evals.slice(0, 5)} /></Band></div></>;
}
