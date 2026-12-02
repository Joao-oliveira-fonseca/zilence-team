import { useState } from "react";
import { Crosshair, Star, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { EmptyState, StatCard } from "@/components/common/Page";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { AddButton, Band, categories, Choice, DraftDialog, Field, PlayerChoice, roles, Subviews } from "./shared";

export function Roster() {
  const { t } = useI18n();
  return <><div className="grid grid-cols-2 gap-3 sm:grid-cols-5">{[1, 2, 3, 4, 5].map((n) => <div key={n} className="rounded-md border border-dashed border-border p-4"><p className="eyebrow">{t("val.slot", { n })}</p><UserRound className="my-6 size-8 text-muted-foreground/40" /><p className="text-xs text-muted-foreground">—</p></div>)}</div><Band title="val.reserves"><EmptyState text={t("val.noPlayers")} /></Band></>;
}

export function PlayersScreen() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const [igl, setIgl] = useState(false);
  return <>
    <div className="mb-5 flex flex-wrap items-center gap-3"><AddButton label="players.add" onClick={() => setOpen(true)} /><Button variant="outline" size="sm" onClick={() => setProfile(true)}><UserRound />{t("val.previewPlayer")}</Button></div>
    <Subviews items={[
      { id: "players", label: "nav.players", content: <><div className="flex flex-col gap-3 sm:flex-row"><Input className="sm:max-w-xs" aria-label={t("common.search")} placeholder={t("players.searchPlaceholder")} /><div className="w-full sm:w-48"><Choice label="val.role" options={[{ value: "all", label: t("common.all") }, ...roles.map((role) => ({ value: role, label: t(`val.role.${role}`) }))]} /></div></div><EmptyState text={t("val.noPlayers")} /></> },
      { id: "roster", label: "val.roster", content: <Roster /> },
    ]} />
    <DraftDialog title={t("players.createTitle")} open={open} onOpenChange={setOpen}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="players.nickname"><Input autoComplete="off" /></Field><Field label="players.realName"><Input /></Field>
        <Field label="val.riotId"><Input /></Field><Field label="players.avatar"><Input type="url" /></Field>
        <Choice label="val.role" options={roles.map((role) => ({ value: role, label: t(`val.role.${role}`) }))} />
        <Choice label="val.secondaryRole" options={[{ value: "none", label: t("common.none") }, ...roles.map((role) => ({ value: role, label: t(`val.role.${role}`) }))]} />
        <Choice label="players.status" options={[{ value: "active", label: t("status.active") }, { value: "substitute", label: t("status.substitute") }, { value: "trial", label: t("val.trial") }, { value: "inactive", label: t("status.inactive") }]} />
        <Field label="val.joined"><Input type="date" /></Field>
      </div>
      <label className="flex items-center justify-between gap-3 border-y border-border py-3 text-sm">{t("val.igl")}<Switch checked={igl} onCheckedChange={setIgl} aria-label={t("val.igl")} /></label>
      <Field label="val.responsibilities"><Input /></Field><Field label="players.description"><Textarea /></Field><Field label="val.adminNotes"><Textarea /></Field>
    </DraftDialog>
    <DraftDialog title={t("val.profilePreview")} open={profile} onOpenChange={setProfile}>
      <div className="flex items-center gap-4"><div className="grid size-16 place-items-center rounded-md bg-surface"><UserRound className="size-7 text-muted-foreground" /></div><div><p className="font-display text-2xl font-semibold">—</p><p className="text-xs text-muted-foreground">VALORANT</p></div></div>
      <Subviews items={[
        { id: "overview", label: "players.tabOverview", content: <div className="grid gap-4 sm:grid-cols-2">{(["val.role", "val.secondaryRole", "players.status", "val.igl"] as const).map((key) => <div key={key}><p className="eyebrow">{t(key)}</p><p className="mt-2">—</p></div>)}</div> },
        { id: "agents", label: "val.agents", content: <EmptyState text={t("val.noPool")} /> },
        { id: "evaluations", label: "val.evaluations", content: <EmptyState text={t("val.noEvaluations")} /> },
        { id: "notes", label: "val.notes", content: <EmptyState text={t("val.noRecords")} /> },
        { id: "performance", label: "val.performance", content: <EmptyState text={t("val.noEvaluations")} /> },
      ]} />
    </DraftDialog>
  </>;
}

export function EvaluationForm() {
  const { t } = useI18n();
  const [scores, setScores] = useState<Partial<Record<(typeof categories)[number], number>>>({});
  return <>
    <div className="grid gap-4 sm:grid-cols-2"><PlayerChoice /><Field label="eval.date"><Input type="date" /></Field><Choice label="val.context" options={(["individual", "training", "championship", "scrim", "review"] as const).map((context) => ({ value: context, label: t(`val.context.${context}`) }))} /><Field label="vis.coach"><Input disabled value="—" /></Field></div>
    {categories.map((category) => <section key={category} className="border-t border-border pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-xl font-semibold">{t(`val.cat.${category}`)}</h3><div className="flex items-center gap-1" role="radiogroup" aria-label={t(`val.cat.${category}`)}>{[1, 2, 3, 4, 5].map((n) => <Button key={n} type="button" variant="ghost" size="icon" role="radio" aria-checked={scores[category] === n} aria-label={`${t(`val.cat.${category}`)} ${n}`} onClick={() => setScores((old) => ({ ...old, [category]: n }))}><Star className={cn("size-5", (scores[category] ?? 0) >= n ? "fill-primary text-primary" : "text-muted-foreground/40")} /></Button>)}<Button type="button" variant="ghost" size="sm" onClick={() => setScores((old) => ({ ...old, [category]: 0 }))}>{t("val.clearScore")}</Button></div></div><ul className="my-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">{t(`val.criteria.${category}`).split(";").map((criterion) => <li key={criterion}>{criterion}</li>)}</ul><Field label="eval.comments"><Textarea rows={2} /></Field></section>)}
  </>;
}

export function EvaluationScreen() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return <><AddButton label="eval.new" onClick={() => setOpen(true)} /><div className="mt-5"><Subviews items={[
    { id: "evaluations", label: "val.evaluations", content: <EmptyState text={t("val.noEvaluations")} /> },
    { id: "performance", label: "val.performance", content: <><div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{categories.map((category) => <StatCard key={category} label={t(`val.cat.${category}`)} value="—" />)}</div><Band title="eval.evolution"><EmptyState text={t("val.noEvaluations")} /></Band></> },
    { id: "reports", label: "val.reports", content: <EmptyState text={t("val.noRecords")} /> },
  ]} /></div><DraftDialog title={t("eval.new")} open={open} onOpenChange={setOpen}><EvaluationForm /></DraftDialog></>;
}

export function OverviewScreen({ onPlayers }: { onPlayers: () => void }) {
  const { t } = useI18n();
  return <><div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><StatCard label={t("overview.kpiActive")} value="—" accent /><StatCard label={t("val.reserves")} value="—" /><StatCard label={t("overview.kpiAverage")} value="—" /><StatCard label={t("overview.kpiEvents")} value="—" /></div><div className="mt-6"><Band title="val.roster" action={<Button variant="outline" size="sm" onClick={onPlayers}><Crosshair />{t("nav.players")}</Button>}><Roster /></Band><div className="grid gap-6 lg:grid-cols-2"><Band title="overview.upcoming"><EmptyState text={t("val.noRecords")} /></Band><Band title="overview.recentEvals"><EmptyState text={t("val.noEvaluations")} /></Band><Band title="overview.teamEvolution"><EmptyState text={t("val.noEvaluations")} /></Band><Band title="val.recentActivity"><EmptyState text={t("val.noRecords")} /></Band></div></div></>;
}