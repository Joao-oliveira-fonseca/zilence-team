import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { ArrowUpRight, Eraser, Hand, Pencil, RotateCcw, Trash2, Type } from "lucide-react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { type BoardDocument, type Token, type Stroke } from "./board-model";
import agents from "@/components/valorant/agents.json";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import type { TranslationKey } from "@/i18n/pt";
import { cn } from "@/lib/utils";

type Pt = { x: number; y: number };
type Kind = Token["kind"];
type Tool = "move" | "pan" | "draw" | "arrow" | "erase";
type MapDef = { id: string; name: string; image: string; info: string };

const LOL_MAPS: MapDef[] = [
  { id: "rift", name: "Summoner's Rift", image: "/assets/maps/lol-summoners-rift.png", info: "5v5 · Top / Jungle / Mid / Bot" },
  { id: "aram", name: "Howling Abyss", image: "/assets/maps/lol-howling-abyss.png", info: "ARAM · 1 lane" },
];
const VAL_NAMES: [string, string][] = [["Ascent", "A/B"], ["Bind", "A/B"], ["Haven", "A/B/C"], ["Split", "A/B"], ["Lotus", "A/B/C"], ["Sunset", "A/B"], ["Icebox", "A/B"], ["Breeze", "A/B"], ["Pearl", "A/B"], ["Fracture", "A/B"], ["Abyss", "A/B"], ["Corrode", "A/B"], ["Summit", "A/B"]];
const VAL_MAPS: MapDef[] = VAL_NAMES.map(([name, sites]) => ({ id: name.toLowerCase(), name, image: `/assets/maps/val-${name.toLowerCase()}.png`, info: `Sites ${sites}` }));

const ELEMENTS: Record<"lol" | "valorant", { kind: Kind; key: TranslationKey }[]> = {
  lol: [{ kind: "ward", key: "board.ward" }, { kind: "control", key: "board.control" }, { kind: "zone", key: "board.zone" }, { kind: "dragon", key: "board.dragon" }, { kind: "baron", key: "board.baron" }, { kind: "herald", key: "board.herald" }],
  valorant: [{ kind: "smoke", key: "board.smoke" }, { kind: "molly", key: "board.molly" }, { kind: "flash", key: "board.flash" }, { kind: "wall", key: "board.wall" }, { kind: "spike", key: "board.spike" }],
};
const COLORS = ["#FF781F", "#FFFFFF", "#3B82F6", "#EF4444"];
let seq = 0;
const uid = () => `${Date.now()}-${seq++}`;

function TokenShape({ tk }: { tk: Token }) {
  switch (tk.kind) {
    case "ally": case "enemy":
      return <><circle r="24" fill={tk.kind === "ally" ? "#3B82F6" : "#EF4444"} stroke="#000" strokeWidth="3" /><text y="8" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="700" pointerEvents="none">{tk.label}</text></>;
    case "ward": return <path d="M0 -22 L18 14 L-18 14 Z" fill="#EAB308" stroke="#000" strokeWidth="2" />;
    case "control": return <path d="M0 -22 L18 14 L-18 14 Z" fill="#EF4444" stroke="#000" strokeWidth="2" />;
    case "zone": return <circle r="70" fill="#FF781F" fillOpacity="0.2" stroke="#FF781F" strokeWidth="3" strokeDasharray="10 6" />;
    case "smoke": return <circle r="50" fill="#9CA3AF" fillOpacity="0.45" stroke="#E5E7EB" strokeWidth="2" />;
    case "molly": return <circle r="34" fill="#F97316" fillOpacity="0.45" stroke="#F97316" strokeWidth="3" />;
    case "flash": return <path d="M0 -26 L7 -7 L26 0 L7 7 L0 26 L-7 7 L-26 0 L-7 -7 Z" fill="#FDE68A" stroke="#000" strokeWidth="2" />;
    case "wall": return <rect x="-80" y="-7" width="160" height="14" rx="7" fill="#22D3EE" fillOpacity="0.7" stroke="#000" strokeWidth="2" />;
    case "agent": return <><circle r="30" fill={tk.side === "enemy" ? "#EF4444" : "#3B82F6"} /><image href={tk.image} x="-26" y="-26" width="52" height="52" style={{ clipPath: "circle(50%)" }} /></>;
    case "text": return <text textAnchor="middle" fill="#fff" stroke="#000" strokeWidth="5" paintOrder="stroke" fontSize="30" fontWeight="700">{tk.label}</text>;
    case "spike": return <><rect x="-16" y="-16" width="32" height="32" rx="4" fill="#FF781F" stroke="#000" strokeWidth="2" transform="rotate(45)" /><circle r="5" fill="#000" /></>;
    default: return <><circle r="30" fill="#7C3AED" stroke="#000" strokeWidth="3" /><text y="7" textAnchor="middle" fill="#fff" fontSize="18" fontWeight="700" pointerEvents="none">{tk.label}</text></>;
  }
}

export function TacticalBoard({ game, initialDocument, onChange }: { game: "lol" | "valorant"; initialDocument?: BoardDocument; onChange?: (document: BoardDocument) => void }) {
  const { t } = useI18n();
  const maps = game === "lol" ? LOL_MAPS : VAL_MAPS;
  const svgRef = useRef<SVGSVGElement>(null);
  const [mapId, setMapId] = useState(initialDocument?.mapId ?? maps[0]?.id ?? "");
  const [tool, setTool] = useState<Tool>("move");
  const [color, setColor] = useState(COLORS[0] ?? "#FF781F");
  const [tokens, setTokens] = useState<Token[]>(initialDocument?.tokens ?? []);
  const [strokes, setStrokes] = useState<Stroke[]>(initialDocument?.strokes ?? []);
  const [history, setHistory] = useState<{ tokens: Token[]; strokes: Stroke[] }[]>([]);
  const drag = useRef<string | null>(null);
  const drawing = useRef<string | null>(null);
  const current = maps.find((m) => m.id === mapId) ?? maps[0];

  useEffect(() => { onChange?.({ mapId, tokens, strokes }); }, [mapId, tokens, strokes, onChange]);
  const snapshot = () => setHistory((h) => [...h.slice(-30), { tokens, strokes }]);
  const toPt = (e: RPointerEvent): Pt => {
    const r = svgRef.current?.getBoundingClientRect();
    if (!r) return { x: 0, y: 0 };
    return { x: Math.max(0, Math.min(1000, ((e.clientX - r.left) / r.width) * 1000)), y: Math.max(0, Math.min(1000, ((e.clientY - r.top) / r.height) * 1000)) };
  };
  const labels: Partial<Record<Kind, string>> = { dragon: "D", baron: "B", herald: "H" };
  const addToken = (kind: Kind) => {
    snapshot();
    const n = tokens.length;
    const label = kind === "ally" || kind === "enemy" ? String(tokens.filter((x) => x.kind === kind).length + 1) : labels[kind] ?? "";
    setTokens((ts) => [...ts, { id: uid(), kind, label, x: 420 + (n % 6) * 30, y: 480 + Math.floor(n / 6) * 30 }]);
  };
  const [side, setSide] = useState<"ally" | "enemy">("ally");
  const addAgent = (id: string) => { const a = agents.find((x) => x.id === id); if (!a) return; snapshot(); setTokens((ts) => [...ts, { id: uid(), kind: "agent", label: a.name, image: a.image, side, x: 500, y: 500 }]); };
  const addText = () => { const txt = prompt(t("board.textPrompt")); if (!txt?.trim()) return; snapshot(); setTokens((ts) => [...ts, { id: uid(), kind: "text", label: txt.trim().slice(0, 40), x: 500, y: 500 }]); };
  const onBoardDown = (e: RPointerEvent<SVGSVGElement>) => {
    if (tool !== "draw" && tool !== "arrow") return;
    snapshot();
    const id = uid();
    drawing.current = id;
    e.currentTarget.setPointerCapture(e.pointerId);
    setStrokes((s) => [...s, { id, color, points: [toPt(e)], ...(tool === "arrow" ? { arrow: true } : {}) }]);
  };
  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const p = toPt(e);
    const d = drag.current, w = drawing.current;
    if (d) setTokens((ts) => ts.map((tk) => tk.id === d ? { ...tk, ...p } : tk));
    else if (w) setStrokes((s) => s.map((st) => st.id === w ? { ...st, points: st.arrow ? [st.points[0] ?? p, p] : [...st.points, p] } : st));
  };
  const onUp = () => { drag.current = null; drawing.current = null; };
  const onTokenDown = (e: RPointerEvent, tk: Token) => {
    e.stopPropagation();
    if (tool === "erase") { snapshot(); setTokens((ts) => ts.filter((x) => x.id !== tk.id)); return; }
    if (tool !== "move") return;
    snapshot();
    drag.current = tk.id;
    svgRef.current?.setPointerCapture(e.pointerId);
  };
  const undo = () => setHistory((h) => { const last = h[h.length - 1]; if (last) { setTokens(last.tokens); setStrokes(last.strokes); } return h.slice(0, -1); });
  const clear = () => { snapshot(); setTokens([]); setStrokes([]); };

  return <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
    <div className="min-w-0 overflow-hidden rounded-md border border-border bg-black">
      <TransformWrapper minScale={1} maxScale={5} wheel={{ step: 0.08 }} panning={{ disabled: tool !== "pan", velocityDisabled: true }} pinch={{ disabled: tool !== "pan" }} doubleClick={{ disabled: true }}>
        {({ zoomIn, zoomOut, resetTransform }) => <>
          <div className="flex justify-end gap-1 border-b border-border bg-background p-1">
            <Button size="sm" variant="ghost" aria-label={t("board.zoomOut")} onClick={() => zoomOut()}>−</Button>
            <Button size="sm" variant="ghost" aria-label={t("board.zoomIn")} onClick={() => zoomIn()}>+</Button>
            <Button size="sm" variant="ghost" onClick={() => resetTransform()}>{t("board.resetView")}</Button>
          </div>
          <TransformComponent wrapperStyle={{ width: "100%", aspectRatio: "1", touchAction: "none" }} contentStyle={{ width: "100%" }}>
      <svg ref={svgRef} viewBox="0 0 1000 1000" className={cn("block aspect-square w-full touch-none select-none", (tool === "draw" || tool === "arrow") && "cursor-crosshair")} onPointerDown={onBoardDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} role="img" aria-label={`${t("board.title")} — ${current?.name ?? ""}`}>
        <defs>{COLORS.map((c) => <marker key={c} id={`ah-${c.slice(1)}`} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill={c} /></marker>)}</defs>
        <rect width="1000" height="1000" fill="#000" />
        {current && <image href={current.image} x="0" y="0" width="1000" height="1000" preserveAspectRatio="xMidYMid meet" />}
        {strokes.map((s) => <polyline key={s.id} points={s.points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={s.color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" {...(s.arrow ? { markerEnd: `url(#ah-${s.color.slice(1)})` } : {})} onPointerDown={(e) => { if (tool === "erase") { e.stopPropagation(); snapshot(); setStrokes((all) => all.filter((x) => x.id !== s.id)); } }} className={tool === "erase" ? "cursor-pointer" : ""} />)}
        {tokens.map((tk) => <g key={tk.id} transform={`translate(${tk.x} ${tk.y})`} onPointerDown={(e) => onTokenDown(e, tk)} className={tool === "draw" ? "" : "cursor-grab"}><TokenShape tk={tk} /></g>)}
      </svg>
          </TransformComponent>
        </>}
      </TransformWrapper>
    </div>
    <aside className="space-y-4">
      <label className="block text-sm"><span className="eyebrow mb-1 block">{t("board.map")}</span>
        <select className="w-full rounded-md border border-border bg-background px-3 py-2" value={current?.id ?? ""} onChange={(e) => { if ((tokens.length || strokes.length) && !confirm(t("val.discardBoard"))) return; setMapId(e.target.value); setTokens([]); setStrokes([]); setHistory([]); }}>{maps.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        {current && <span className="mt-1 block text-xs text-muted-foreground">{current.info}</span>}</label>
      <div><p className="eyebrow mb-2">{t("board.tools")}</p><div className="flex gap-2">
        {([["move", Hand, "board.move"], ["pan", Hand, "board.pan"], ["draw", Pencil, "board.draw"], ["arrow", ArrowUpRight, "board.arrow"], ["erase", Eraser, "board.erase"]] as const).map(([id, Icon, key]) => <Button key={id} size="sm" variant={tool === id ? "default" : "outline"} onClick={() => setTool(id)} aria-label={t(key)} title={t(key)}><Icon className="size-4" /></Button>)}
      </div>
      <div className="mt-2 flex gap-2">{COLORS.map((c) => <button key={c} type="button" aria-label={c} onClick={() => { setColor(c); setTool("draw"); }} className={cn("size-7 rounded-full border-2", color === c ? "border-primary" : "border-border")} style={{ background: c }} />)}</div></div>
      <div><p className="eyebrow mb-2">{t("board.add")}</p><div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="outline" onClick={() => addToken("ally")}>{t("board.ally")}</Button>
        <Button size="sm" variant="outline" onClick={() => addToken("enemy")}>{t("board.enemy")}</Button>
        {ELEMENTS[game].map((el) => <Button key={el.kind} size="sm" variant="outline" onClick={() => addToken(el.kind)}>{t(el.key)}</Button>)}
        <Button size="sm" variant="outline" onClick={addText}><Type className="size-4" />{t("board.text")}</Button>
      </div></div>
      {game === "valorant" && <div><p className="eyebrow mb-2">{t("board.agents")}</p><div className="mb-2 flex gap-2"><Button size="sm" variant={side === "ally" ? "default" : "outline"} onClick={() => setSide("ally")}>{t("board.ally")}</Button><Button size="sm" variant={side === "enemy" ? "default" : "outline"} onClick={() => setSide("enemy")}>{t("board.enemy")}</Button></div><div className="grid max-h-48 grid-cols-6 gap-1 overflow-y-auto">{agents.map((a) => <button key={a.id} type="button" title={a.name} aria-label={a.name} onClick={() => addAgent(a.id)} className="rounded border border-border p-0.5 hover:border-primary"><img src={a.image} alt="" className="aspect-square w-full" loading="lazy" /></button>)}</div></div>}
      <div className="flex gap-2"><Button size="sm" variant="outline" onClick={undo} disabled={!history.length}><RotateCcw className="size-4" />{t("board.undo")}</Button><Button size="sm" variant="ghost" onClick={clear}><Trash2 className="size-4" />{t("board.clear")}</Button></div>
      <p className="text-xs text-muted-foreground">{t("board.hint")}</p>
    </aside>
  </div>;
}
