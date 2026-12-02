import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/Page";
import { useI18n, type TranslationKey } from "@/i18n";
import agents from "./agents.json";
import { Choice, DraftDialog, Field, PlayerChoice, Subviews } from "./shared";

type Agent = (typeof agents)[number];
const classLabels: Record<string, TranslationKey> = { duelist: "val.role.duelist", initiator: "val.role.initiator", controller: "val.role.controller", sentinel: "val.role.sentinel" };

export function AgentScreens() {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [selected, setSelected] = useState<Agent | null>(null);
  const filtered = agents.filter((agent) => (role === "all" || agent.role === role) && agent.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <>
    <Subviews items={[
      { id: "catalog", label: "val.catalog", content: <><div className="mb-5 grid items-end gap-3 sm:grid-cols-[1fr_220px]"><Input placeholder={t("val.searchAgent")} aria-label={t("val.searchAgent")} value={query} onChange={(event) => setQuery(event.target.value)} /><Choice label="val.role" value={role} onChange={setRole} options={[{ value: "all", label: t("common.all") }, ...Object.entries(classLabels).map(([value, key]) => ({ value, label: t(key) }))]} /></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">{filtered.map((agent) => <Button key={agent.id} variant="outline" className="h-auto min-w-0 flex-col items-start gap-2 overflow-hidden p-0 text-left" onClick={() => setSelected(agent)}><div className="aspect-square w-full bg-surface"><img src={agent.image} alt={agent.name} loading="lazy" width={256} height={256} className="h-full w-full object-contain" /></div><div className="w-full px-3 pb-3"><p className="truncate font-display text-xl font-semibold uppercase">{agent.name}</p><p className="mt-1 text-xs text-muted-foreground">{t(classLabels[agent.role] ?? "val.role.flex")}</p></div></Button>)}</div>{filtered.length === 0 && <EmptyState text={t("val.noAgents")} />}</> },
      { id: "pools", label: "val.pool", content: <><PlayerChoice /><EmptyState text={t("val.noPool")} /></> },
    ]} />
    <DraftDialog title={selected?.name ?? t("val.agentDetail")} open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
      {selected && <><div className="flex items-center gap-5"><img src={selected.image} alt={selected.name} width={128} height={128} className="size-28 object-contain" /><Badge variant="soft">{t(classLabels[selected.role] ?? "val.role.flex")}</Badge></div><PlayerChoice /><Choice label="val.mastery" options={[{ value: "primary", label: t("val.mastery.primary") }, { value: "secondary", label: t("val.mastery.secondary") }, { value: "developing", label: t("val.mastery.developing") }]} /><Field label="champ.mastery"><Textarea /></Field></>}
    </DraftDialog>
  </>;
}