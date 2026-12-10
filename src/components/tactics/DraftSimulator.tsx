import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pause, Play, RotateCcw, SkipForward, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/i18n";
import { championsQueryOptions, type Champion } from "@/lib/champions";

type Side = "blue" | "red";
type Turn = { side: Side; kind: "ban" | "pick" };
const b = (kind: Turn["kind"]): Turn => ({ side: "blue", kind });
const r = (kind: Turn["kind"]): Turn => ({ side: "red", kind });
// Official tournament draft order (20 turns)
const ORDER: Turn[] = [
  b("ban"), r("ban"), b("ban"), r("ban"), b("ban"), r("ban"),
  b("pick"), r("pick"), r("pick"), b("pick"), b("pick"), r("pick"),
  r("ban"), b("ban"), r("ban"), b("ban"),
  r("pick"), b("pick"), b("pick"), r("pick"),
];
const TIMES = [30, 45, 60, 0];

export function DraftSimulator() {
  const { t } = useI18n();
  const champs = useQuery(championsQueryOptions);
  const [slots, setSlots] = useState<(Champion | null)[]>([]);
  const [query, setQuery] = useState("");
  const [turnTime, setTurnTime] = useState(30);
  const [left, setLeft] = useState(30);
  const [running, setRunning] = useState(false);
  const step = slots.length;
  const turn = ORDER[step];
  const used = useMemo(() => new Set(slots.filter((c): c is Champion => c !== null).map((c) => c.id)), [slots]);

  const commit = (c: Champion | null) => {
    if (!turn) return;
    setSlots((s) => [...s, c]);
    setLeft(turnTime);
  };

  useEffect(() => {
    if (!running || !turn || turnTime === 0) return;
    if (left <= 0) { commit(null); return; }
    const id = setTimeout(() => setLeft((l) => l - 1), 1000);
    return () => clearTimeout(id);
  }, [running, left, turn, turnTime]);

  const reset = () => { setSlots([]); setLeft(turnTime); setRunning(false); };
  const undo = () => { setSlots((s) => s.slice(0, -1)); setLeft(turnTime); };
  const list = (champs.data?.champions ?? []).filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));
  const of = (side: Side, kind: Turn["kind"]) => ORDER.map((o, i) => ({ ...o, i })).filter((o) => o.side === side && o.kind === kind);

  const Column = ({ side }: { side: Side }) => (
    <div className="space-y-3">
      <h3 className={`text-sm font-semibold ${side === "blue" ? "text-sky-400" : "text-red-400"}`}>{t(side === "blue" ? "draftsim.blue" : "draftsim.red")}</h3>
      <div className="flex gap-1">{of(side, "ban").map((o) => {
        const c = slots[o.i];
        return <div key={o.i} className={`size-9 overflow-hidden rounded border ${o.i === step ? "border-primary" : "border-border"} bg-muted`}>{c && <img src={c.icon} alt={c.name} className="size-full object-cover grayscale" />}</div>;
      })}</div>
      <div className="space-y-1.5">{of(side, "pick").map((o, n) => {
        const c = slots[o.i];
        return <div key={o.i} className={`flex items-center gap-2 rounded-md border p-1.5 ${o.i === step ? "border-primary" : "border-border"}`}>
          <div className="size-10 shrink-0 overflow-hidden rounded bg-muted">{c && <img src={c.icon} alt={c.name} className="size-full object-cover" />}</div>
          <span className="min-w-0 truncate text-sm">{c?.name ?? (slots.length > o.i ? "—" : `${t("draftsim.pick")} ${n + 1}`)}</span>
        </div>;
      })}</div>
    </div>
  );

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-2">
      <div className={`rounded-md border px-3 py-1.5 text-sm font-semibold ${turn ? (turn.side === "blue" ? "border-sky-500 text-sky-400" : "border-red-500 text-red-400") : "border-border"}`}>
        {turn ? `${t(turn.side === "blue" ? "draftsim.blue" : "draftsim.red")} · ${t(turn.kind === "ban" ? "draftsim.ban" : "draftsim.pick")} · ${step + 1}/20` : t("draftsim.done")}
      </div>
      {turn && turnTime > 0 && <div className={`w-14 text-center font-mono text-lg ${left <= 5 ? "text-primary" : ""}`}>{left}s</div>}
      <select aria-label={t("draftsim.time")} className="rounded-md border border-border bg-background px-2 py-1.5 text-sm" value={turnTime} onChange={(e) => { const v = Number(e.target.value); setTurnTime(v); setLeft(v); }}>
        {TIMES.map((s) => <option key={s} value={s}>{s === 0 ? t("draftsim.noTimer") : `${s}s`}</option>)}
      </select>
      {turnTime > 0 && turn && <Button size="sm" variant="outline" onClick={() => setRunning((v) => !v)}>{running ? <Pause className="size-4" /> : <Play className="size-4" />}{t(running ? "draftsim.pause" : "draftsim.start")}</Button>}
      <Button size="sm" variant="outline" disabled={!turn} onClick={() => commit(null)}><SkipForward className="size-4" />{t("draftsim.skip")}</Button>
      <Button size="sm" variant="outline" disabled={step === 0} onClick={undo}><Undo2 className="size-4" />{t("board.undo")}</Button>
      <Button size="sm" variant="outline" onClick={reset}><RotateCcw className="size-4" />{t("draftsim.reset")}</Button>
    </div>
    <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)_220px]">
      <Column side="blue" />
      <div className="min-w-0 space-y-2">
        <Input placeholder={t("draftsim.search")} value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="grid max-h-[520px] grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2 overflow-y-auto rounded-md border border-border p-2">
          {champs.isPending && <p className="col-span-full p-4 text-sm text-muted-foreground">…</p>}
          {list.map((c) => {
            const off = used.has(c.id) || !turn;
            return <button key={c.id} type="button" disabled={off} onClick={() => commit(c)} className="flex flex-col items-center gap-1 rounded p-1 hover:bg-muted disabled:opacity-30">
              <img src={c.icon} alt="" className="size-12 rounded object-cover" loading="lazy" />
              <span className="w-full truncate text-center text-[10px]">{c.name}</span>
            </button>;
          })}
        </div>
      </div>
      <Column side="red" />
    </div>
  </div>;
}
