import { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/Page";
import { useI18n, type TranslationKey } from "@/i18n";
import { cn } from "@/lib/utils";
import agents from "./agents.json";
import { Choice, DraftDialog, Field, PlayerChoice, Subviews } from "./shared";
import { useAgentPool, usePlayers, useSave, useDelete, type ValAgent } from "./data";

type Agent = (typeof agents)[number];
const classLabels: Record<string, TranslationKey> = { duelist: "val.role.duelist", initiator: "val.role.initiator", controller: "val.role.controller", sentinel: "val.role.sentinel" };

export function AgentScreens() {
  const { t } = useI18n();
  const { data: pools } = useAgentPool();
  const { data: players } = usePlayers();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("all");
  const [player, setPlayer] = useState("none");
  const [selected, setSelected] = useState<{ agent: Agent; entry: ValAgent | null } | null>(null);
  const filtered = agents.filter((a) => (role === "all" || a.role === role) && a.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const entries = pools.filter((p) => player === "none" || p.player_id === player);
  return <>
    <Subviews items={[
      { id: "catalog", label: "val.catalog", content: <><div className="mb-5 grid items-end gap-3 sm:grid-cols-[1fr_220px]"><Input placeholder={t("val.searchAgent")} aria-label={t("val.searchAgent")} value={query} onChange={(e) => setQuery(e.target.value)} /><Choice label="val.role" value={role} onChange={setRole} options={[{ value: "all", label: t("common.all") }, ...Object.entries(classLabels).map(([value, key]) => ({ value, label: t(key) }))]} /></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">{filtered.map((agent) => <Button key={agent.id} variant="outline" className="h-auto min-w-0 flex-col items-start gap-2 overflow-hidden p-0 text-left" onClick={() => setSelected({ agent, entry: null })}><div className="aspect-square w-full bg-surface"><img src={agent.image} alt={agent.name} loading="lazy" width={256} height={256} className="h-full w-full object-contain" /></div><div className="w-full px-3 pb-3"><p className="truncate font-display text-xl font-semibold uppercase">{agent.name}</p><p className="mt-1 text-xs text-muted-foreground">{t(classLabels[agent.role] ?? "val.role.flex")}</p></div></Button>)}</div>{!filtered.length && <EmptyState text={t("val.noAgents")} />}</> },
      { id: "pools", label: "val.pool", content: <><PlayerChoice value={player} onChange={setPlayer} allowNone />{entries.length ? <div className="mt-4 divide-y divide-border">{entries.map((entry) => { const agent = agents.find((a) => a.id === entry.agent_id); return <div key={entry.id} className="flex items-start gap-3 py-4">{agent && <img src={agent.image} alt={entry.agent_name} width={56} height={56} className="size-14 shrink-0 object-contain" />}<div className="min-w-0 flex-1"><p className="break-words font-medium">{entry.agent_name} · {players.find((p) => p.id === entry.player_id)?.nickname ?? "—"}</p><p className="text-sm text-primary">{entry.rating}/5</p><p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{entry.comment}</p></div>{agent && <Button variant="outline" size="sm" onClick={() => setSelected({ agent, entry })}>{t("common.edit")}</Button>}</div>; })}</div> : <EmptyState text={t("val.noPool")} />}</> },
    ]} />
    {selected && <PoolEditor key={selected.entry?.id ?? selected.agent.id} agent={selected.agent} entry={selected.entry} onClose={() => setSelected(null)} />}
  </>;
}

function PoolEditor({ agent, entry, onClose }: { agent: Agent; entry: ValAgent | null; onClose: () => void }) {
  const { t } = useI18n();
  const { data: pools } = useAgentPool();
  const [playerId, setPlayerId] = useState(entry?.player_id ?? "");
  const [rating, setRating] = useState(entry?.rating ?? 3);
  const [comment, setComment] = useState(entry?.comment ?? "");
  const save = useSave("valorant_agent_pool", onClose);
  const deletion = useDelete("valorant_agent_pool", onClose);
  const deleteTarget = pools.find((p) => p.player_id === playerId && p.agent_id === agent.id);
  function choosePlayer(id: string) {
    setPlayerId(id);
    const existing = pools.find((p) => p.player_id === id && p.agent_id === agent.id);
    setRating(existing?.rating ?? 3);
    setComment(existing?.comment ?? "");
  }
  return <DraftDialog title={agent.name} open onOpenChange={(o) => { if (!o && !save.isPending && !deletion.isPending) onClose(); }} saving={save.isPending || deletion.isPending} {...(deleteTarget ? { onDelete: () => { if (confirm(t("val.confirmDeleteRecord"))) deletion.mutate(deleteTarget.id); } } : {})} onSave={() => {
    if (!playerId) { toast.error(t("val.selectPlayer")); return; }
    const existing = pools.find((p) => p.player_id === playerId && p.agent_id === agent.id);
    save.mutate({ ...(existing ? { id: existing.id } : {}), values: { player_id: playerId, agent_id: agent.id, agent_name: agent.name, rating, comment } });
  }}>
    <div className="flex items-center gap-5"><img src={agent.image} alt={agent.name} width={128} height={128} className="size-28 object-contain" /><Badge variant="soft">{t(classLabels[agent.role] ?? "val.role.flex")}</Badge></div>
    <PlayerChoice value={playerId} onChange={choosePlayer} />
    <div><p className="mb-2 text-sm font-medium">{t("val.mastery")}</p><div className="flex gap-1" role="radiogroup" aria-label={t("val.mastery")}>{[1, 2, 3, 4, 5].map((n) => <Button key={n} type="button" variant="ghost" size="icon" role="radio" aria-checked={rating === n} aria-label={`${t("val.mastery")} ${n}`} onClick={() => setRating(n)}><Star className={cn("size-5", rating >= n ? "fill-primary text-primary" : "text-muted-foreground/40")} /></Button>)}</div></div>
    <Field label="champ.mastery"><Textarea value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
  </DraftDialog>;
}
