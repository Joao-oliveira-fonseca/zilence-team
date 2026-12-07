import { useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Eraser, Hand, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

type Pt = { x: number; y: number };
type Token = { id: string; kind: "ally" | "enemy" | "util" | "ward"; label: string; x: number; y: number };
type Stroke = { id: string; color: string; points: Pt[] };
type Tool = "move" | "draw" | "erase";

const VAL_MAPS: { name: string; sites: 2 | 3 }[] = [
  { name: "Ascent", sites: 2 }, { name: "Bind", sites: 2 }, { name: "Haven", sites: 3 }, { name: "Split", sites: 2 },
  { name: "Lotus", sites: 3 }, { name: "Sunset", sites: 2 }, { name: "Icebox", sites: 2 }, { name: "Breeze", sites: 2 },
  { name: "Pearl", sites: 2 }, { name: "Fracture", sites: 2 }, { name: "Abyss", sites: 2 },
];
const COLORS = ["#FF781F", "#FFFFFF", "#3B82F6", "#EF4444"];
let seq = 0;
const uid = () => `${Date.now()}-${seq++}`;

function RiftMap() {
  return <g>
    <rect width="1000" height="1000" fill="#0d1410" />
    <path d="M0 1000 L1000 0" stroke="#1d3a4a" strokeWidth="70" />
    <path d="M90 910 L90 90 L910 90" fill="none" stroke="#2a2a2a" strokeWidth="60" strokeLinejoin="round" />
    <path d="M90 910 L910 910 L910 90" fill="none" stroke="#2a2a2a" strokeWidth="60" strokeLinejoin="round" />
    <path d="M120 880 L880 120" stroke="#2a2a2a" strokeWidth="55" />
    <circle cx="60" cy="940" r="120" fill="#13243a" stroke="#3B82F6" strokeWidth="3" />
    <circle cx="940" cy="60" r="120" fill="#3a1313" stroke="#EF4444" strokeWidth="3" />
    <circle cx="330" cy="330" r="34" fill="#1d3a4a" stroke="#555" /><text x="330" y="336" textAnchor="middle" fill="#aaa" fontSize="20">Baron</text>
    <circle cx="670" cy="670" r="34" fill="#1d3a4a" stroke="#555" /><text x="670" y="676" textAnchor="middle" fill="#aaa" fontSize="20">Dragon</text>
    <text x="40" y="60" fill="#777" fontSize="24">TOP</text><text x="470" y="470" fill="#777" fontSize="24">MID</text><text x="900" y="980" fill="#777" fontSize="24">BOT</text>
  </g>;
}

function ValMap({ sites }: { sites: 2 | 3 }) {
  const siteXs = sites === 3 ? [180, 500, 820] : [220, 780];
  const names = sites === 3 ? ["A", "B", "C"] : ["A", "B"];
  return <g>
    <rect width="1000" height="1000" fill="#111" />
    <rect x="380" y="40" width="240" height="110" rx="8" fill="#3a1313" stroke="#EF4444" /><text x="500" y="105" textAnchor="middle" fill="#ddd" fontSize="26">DEF</text>
    <rect x="380" y="850" width="240" height="110" rx="8" fill="#13243a" stroke="#3B82F6" /><text x="500" y="915" textAnchor="middle" fill="#ddd" fontSize="26">ATK</text>
    {siteXs.map((x, i) => <g key={x}>
      <path d={`M500 850 L${x} 560 L${x} 300 L500 150`} fill="none" stroke="#2a2a2a" strokeWidth="70" strokeLinejoin="round" />
      <rect x={x - 110} y="240" width="220" height="180" rx="10" fill="#1c1c1c" stroke="#FF781F" strokeWidth="2" />
      <text x={x} y="345" textAnchor="middle" fill="#FF781F" fontSize="56" fontWeight="700">{names[i]}</text>
    </g>)}
    {sites === 2 && <><path d="M500 850 L500 150" stroke="#2a2a2a" strokeWidth="60" /><text x="500" y="560" textAnchor="middle" fill="#777" fontSize="26">MID</text></>}
  </g>;
}

export function TacticalBoard({ game }: { game: "lol" | "valorant" }) {
  const { t } = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);
  const [map, setMap] = useState(VAL_MAPS[0]?.name ?? "Ascent");
  const [tool, setTool] = useState<Tool>("move");
  const [color, setColor] = useState(COLORS[0] ?? "#FF781F");
  const [tokens, setTokens] = useState<Token[]>([]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [history, setHistory] = useState<{ tokens: Token[]; strokes: Stroke[] }[]>([]);
  const drag = useRef<{ id: string } | null>(null);
  const drawing = useRef<string | null>(null);

  const snapshot = () => setHistory((h) => [...h.slice(-30), { tokens, strokes }]);
  const toPt = (e: RPointerEvent): Pt => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const r = svg.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 1000, y: ((e.clientY - r.top) / r.height) * 1000 };
  };
  const addToken = (kind: Token["kind"], label: string) => {
    snapshot();
    const n = tokens.length;
    setTokens((ts) => [...ts, { id: uid(), kind, label, x: 420 + (n % 6) * 30, y: 480 + Math.floor(n / 6) * 30 }]);
  };
  const onBoardDown = (e: RPointerEvent<SVGSVGElement>) => {
    if (tool !== "draw") return;
    snapshot();
    const id = uid();
    drawing.current = id;
    e.currentTarget.setPointerCapture(e.pointerId);
    setStrokes((s) => [...s, { id, color, points: [toPt(e)] }]);
  };
  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const p = toPt(e);
    if (drag.current) { const id = drag.current.id; setTokens((ts) => ts.map((tk) => tk.id === id ? { ...tk, ...p } : tk)); }
    else if (drawing.current) { const id = drawing.current; setStrokes((s) => s.map((st) => st.id === id ? { ...st, points: [...st.points, p] } : st)); }
  };
  const onUp = () => { drag.current = null; drawing.current = null; };
  const onTokenDown = (e: RPointerEvent, tk: Token) => {
    e.stopPropagation();
    if (tool === "erase") { snapshot(); setTokens((ts) => ts.filter((x) => x.id !== tk.id)); return; }
    if (tool !== "move") return;
    snapshot();
    drag.current = { id: tk.id };
    svgRef.current?.setPointerCapture(e.pointerId);
  };
  const undo = () => setHistory((h) => { const last = h[h.length - 1]; if (last) { setTokens(last.tokens); setStrokes(last.strokes); } return h.slice(0, -1); });
  const clear = () => { snapshot(); setTokens([]); setStrokes([]); };
  const fill = { ally: "#3B82F6", enemy: "#EF4444", util: "#FF781F", ward: "#EAB308" } as const;
  const current = VAL_MAPS.find((m) => m.name === map);

  return <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
    <div className="min-w-0 overflow-hidden rounded-md border border-border">
      <svg ref={svgRef} viewBox="0 0 1000 1000" className={cn("block aspect-square w-full touch-none select-none", tool === "draw" && "cursor-crosshair")} onPointerDown={onBoardDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} role="img" aria-label={t("board.title")}>
        {game === "lol" ? <RiftMap /> : <ValMap sites={current?.sites ?? 2} />}
        {strokes.map((s) => <polyline key={s.id} points={s.points.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke={s.color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" onPointerDown={(e) => { if (tool === "erase") { e.stopPropagation(); snapshot(); setStrokes((all) => all.filter((x) => x.id !== s.id)); } }} className={tool === "erase" ? "cursor-pointer" : ""} />)}
        {tokens.map((tk) => <g key={tk.id} transform={`translate(${tk.x} ${tk.y})`} onPointerDown={(e) => onTokenDown(e, tk)} className={tool === "draw" ? "" : "cursor-grab"}>
          {tk.kind === "util" ? <circle r="55" fill={fill.util} fillOpacity="0.3" stroke={fill.util} strokeWidth="3" /> : tk.kind === "ward" ? <path d="M0 -22 L18 14 L-18 14 Z" fill={fill.ward} stroke="#000" strokeWidth="2" /> : <circle r="24" fill={fill[tk.kind]} stroke="#000" strokeWidth="3" />}
          <text y="8" textAnchor="middle" fill="#fff" fontSize="22" fontWeight="700" pointerEvents="none">{tk.label}</text>
        </g>)}
      </svg>
    </div>
    <aside className="space-y-4">
      {game === "valorant" && <label className="block text-sm"><span className="eyebrow mb-1 block">{t("board.map")}</span>
        <select className="w-full rounded-md border border-border bg-background px-3 py-2" value={map} onChange={(e) => setMap(e.target.value)}>{VAL_MAPS.map((m) => <option key={m.name}>{m.name}</option>)}</select></label>}
      <div><p className="eyebrow mb-2">{t("board.tools")}</p><div className="flex gap-2">
        {([["move", Hand, "board.move"], ["draw", Pencil, "board.draw"], ["erase", Eraser, "board.erase"]] as const).map(([id, Icon, key]) => <Button key={id} size="sm" variant={tool === id ? "default" : "outline"} onClick={() => setTool(id)} aria-label={t(key)} title={t(key)}><Icon className="size-4" /></Button>)}
      </div>
      <div className="mt-2 flex gap-2">{COLORS.map((c) => <button key={c} type="button" aria-label={c} onClick={() => { setColor(c); setTool("draw"); }} className={cn("size-7 rounded-full border-2", color === c ? "border-primary" : "border-border")} style={{ background: c }} />)}</div></div>
      <div><p className="eyebrow mb-2">{t("board.add")}</p><div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="outline" onClick={() => addToken("ally", String(tokens.filter((x) => x.kind === "ally").length + 1))}>{t("board.ally")}</Button>
        <Button size="sm" variant="outline" onClick={() => addToken("enemy", String(tokens.filter((x) => x.kind === "enemy").length + 1))}>{t("board.enemy")}</Button>
        <Button size="sm" variant="outline" onClick={() => addToken("util", "")}>{t(game === "lol" ? "board.zone" : "board.smoke")}</Button>
        <Button size="sm" variant="outline" onClick={() => addToken("ward", "")}>{t(game === "lol" ? "board.ward" : "board.spike")}</Button>
      </div></div>
      <div className="flex gap-2"><Button size="sm" variant="outline" onClick={undo} disabled={!history.length}><RotateCcw className="size-4" />{t("board.undo")}</Button><Button size="sm" variant="ghost" onClick={clear}><Trash2 className="size-4" />{t("board.clear")}</Button></div>
      <p className="text-xs text-muted-foreground">{t("board.hint")}</p>
    </aside>
  </div>;
}
