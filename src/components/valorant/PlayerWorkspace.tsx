import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader, EmptyState, StatCard } from "@/components/common/Page";
import { StarLegend } from "@/components/common/StarLegend";
import { useI18n } from "@/i18n";
import { memberQueryOptions } from "@/lib/member";
import { categories, type ValPlayerSection } from "./shared";
import { numericScores, textComments, usePlayers, useEvaluations, useAgentPool, useEvents, type ValEvaluation } from "./data";

export function ValorantPlayerWorkspace({ section, onSectionChange }: { section: ValPlayerSection; onSectionChange: (section: ValPlayerSection) => void }) {
  const { t, locale } = useI18n();
  const { data: member } = useSuspenseQuery(memberQueryOptions);
  const { data: players } = usePlayers();
  const { data: evaluations } = useEvaluations();
  const { data: pools } = useAgentPool();
  const { data: events } = useEvents();
  const player = players.find((p) => p.user_id === member?.userId);
  const ownEvals = evaluations.filter((e) => e.player_id === player?.id);
  const ownPool = pools.filter((p) => p.player_id === player?.id);
  const upcoming = events.filter((e) => new Date(e.starts_at).getTime() >= Date.now());
  const [selected, setSelected] = useState<string | null>(null);
  const detail = ownEvals.find((e) => e.id === selected);
  const titles = { dashboard: "nav.myDashboard", performance: "nav.myPerformance", hub: "nav.teamHub", profile: "nav.myProfile" } as const;
  const eventList = (list: typeof events) => list.length ? <div className="divide-y divide-border">{list.map((e) => <article key={e.id} className="space-y-1 py-4"><h3 className="font-semibold">{e.title}</h3><p className="text-xs text-muted-foreground">{t(`event.${e.event_type}`)} · {new Date(e.starts_at).toLocaleString(locale)}{e.ends_at && ` — ${new Date(e.ends_at).toLocaleString(locale)}`}</p>{e.opponent && <p className="text-sm">{t("ops.opponent")}: {e.opponent}</p>}{e.location && <p className="text-sm">{e.location}</p>}{e.description && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{e.description}</p>}</article>)}</div> : <EmptyState text={t("val.noRecords")} />;
  const evalList = <div className="divide-y divide-border">{ownEvals.map((e) => <div key={e.id} className="flex flex-wrap items-center gap-3 py-3"><p className="min-w-0 flex-1 text-sm">{new Date(e.evaluated_at).toLocaleDateString(locale)} · {e.coach_name}</p><Badge variant="soft">{e.overall ?? "—"}/5</Badge><Button size="sm" variant="outline" onClick={() => setSelected(e.id)}>{t("val.viewEvaluation")}</Button></div>)}{!ownEvals.length && <EmptyState text={t("val.noEvaluations")} />}</div>;
  const poolList = ownPool.length ? <div className="grid gap-3 sm:grid-cols-2">{ownPool.map((p) => <article key={p.id} className="rounded-md border border-border p-4"><h3 className="font-semibold">{p.agent_name} <span className="text-primary">{p.rating}/5</span></h3><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{p.comment}</p></article>)}</div> : <EmptyState text={t("val.noPool")} />;
  return <div className="space-y-5">
    <PageHeader title={`${t(titles[section])} — VALORANT`} subtitle={t("val.sharedOnly")} />
    {!player ? <EmptyState text={t("val.notLinked")} /> : <>
      {section === "dashboard" && <>
        <h2 className="font-display text-2xl font-semibold">{player.nickname} {player.is_igl && <Badge variant="soft">IGL</Badge>}</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><StatCard label={t("val.role")} value={t(`val.role.${player.main_role}`)} /><StatCard label={t("eval.overall")} value={ownEvals[0]?.overall ?? "—"} accent /><StatCard label={t("val.pool")} value={ownPool.length} /><StatCard label={t("overview.kpiEvents")} value={upcoming.length} /></div>
        <div className="grid gap-5 lg:grid-cols-2"><section><div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{t("overview.upcoming")}</h3><Button variant="ghost" size="sm" onClick={() => onSectionChange("hub")}>{t("nav.teamHub")}</Button></div>{eventList(upcoming.slice(0, 5))}</section><section><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{t("val.evaluations")}</h3><Button variant="ghost" size="sm" onClick={() => onSectionChange("performance")}>{t("nav.myPerformance")}</Button></div>{evalList}</section></div>
      </>}
      {section === "performance" && <Tabs defaultValue="evaluations"><TabsList><TabsTrigger value="evaluations">{t("val.evaluations")}</TabsTrigger><TabsTrigger value="pool">{t("val.pool")}</TabsTrigger></TabsList><TabsContent value="evaluations" className="space-y-4"><p className="rounded-md border border-border bg-surface p-3 text-xs leading-relaxed text-muted-foreground">{t("player.evaluationHint")}</p><StarLegend />{evalList}</TabsContent><TabsContent value="pool">{poolList}</TabsContent></Tabs>}
      {section === "hub" && <Tabs defaultValue="calendar"><TabsList><TabsTrigger value="calendar">{t("val.calendar")}</TabsTrigger><TabsTrigger value="roster">{t("val.roster")}</TabsTrigger></TabsList><TabsContent value="calendar">{eventList(events)}</TabsContent><TabsContent value="roster"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{players.map((p) => <article key={p.id} className="rounded-md border border-border p-4"><h3 className="font-semibold">{p.nickname} {p.is_igl && <Badge variant="soft">IGL</Badge>}</h3><p className="mt-1 text-sm text-muted-foreground">{t(`val.role.${p.main_role}`)} · {t(p.roster_slot === "reserve" ? "val.reserves" : "val.starter")}</p></article>)}</div></TabsContent></Tabs>}
      {section === "profile" && <section className="max-w-xl space-y-3 rounded-md border border-border p-5"><h2 className="font-display text-2xl font-semibold">{player.nickname}</h2><p>{player.real_name}</p><p className="text-sm text-muted-foreground">{t(`val.role.${player.main_role}`)} · {player.rank ?? "—"} · {player.region ?? "—"}</p><p className="text-sm">{t(`status.${player.status}`)} · {t(player.roster_slot === "reserve" ? "val.reserves" : "val.starter")}</p>{player.is_igl && <Badge variant="soft">IGL</Badge>}<p className="whitespace-pre-wrap text-sm">{player.description}</p><p className="text-xs text-muted-foreground">{member?.email}</p></section>}
      {detail && <EvaluationDetail evaluation={detail} onClose={() => setSelected(null)} />}
    </>}
  </div>;
}
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
function EvaluationDetail({ evaluation, onClose }: { evaluation: ValEvaluation; onClose: () => void }) {
  const { t, locale } = useI18n();
  const scores = numericScores(evaluation.scores), comments = textComments(evaluation.comments);
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{t("val.evaluations")} · {evaluation.overall ?? "—"}/5</DialogTitle><DialogDescription>{new Date(evaluation.evaluated_at).toLocaleDateString(locale)} · {evaluation.coach_name}</DialogDescription></DialogHeader>{categories.map((c) => <section key={c} className="border-t border-border pt-3"><h3 className="font-semibold">{t(`val.cat.${c}`)} <span className="text-primary">{scores[c] ?? "—"}/5</span></h3><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{comments[c] || t("eval.noComments")}</p></section>)}<Button variant="outline" onClick={onClose}>{t("common.close")}</Button></DialogContent></Dialog>;
}
