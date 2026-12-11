import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/Page";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { AddButton, Choice, DraftDialog, Field, Subviews } from "./shared";
import { localDateInput, localDateTimeInput, useEvents, usePlayers, useSave, useDelete, type ValEvent } from "./data";

const eventTypes = ["training", "scrim", "championship", "official_match", "team_meeting", "draft_review", "other"] as const;
type EventType = (typeof eventTypes)[number];
type EditEvent = { event: ValEvent | null; date: string; type: EventType };

export function OperationsScreens() {
  const { t } = useI18n();
  const { data: events } = useEvents();
  const [editing, setEditing] = useState<EditEvent | null>(null);
  const select = (event: ValEvent) => setEditing({ event, date: localDateInput(new Date(event.starts_at)), type: event.event_type });
  return <><Subviews items={[
    { id: "calendar", label: "val.calendar", content: <CalendarScreen events={events} onNew={(date) => setEditing({ event: null, date, type: "training" })} onSelect={select} /> },
    { id: "training", label: "val.training", content: <><AddButton label="val.addTraining" onClick={() => setEditing({ event: null, date: localDateInput(new Date()), type: "training" })} /><EventList events={events.filter((e) => e.event_type === "training")} onSelect={select} /></> },
    { id: "scrims", label: "ops.scrims", content: <><AddButton label="ops.addScrim" onClick={() => setEditing({ event: null, date: localDateInput(new Date()), type: "scrim" })} /><EventList events={events.filter((e) => e.event_type === "scrim")} onSelect={select} /></> },
  ]} />{editing && <EventEditor key={editing.event?.id ?? `${editing.date}-${editing.type}`} {...editing} onClose={() => setEditing(null)} />}</>;
}

function CalendarScreen({ events, onNew, onSelect }: { events: ValEvent[]; onNew: (date: string) => void; onSelect: (event: ValEvent) => void }) {
  const { t, locale } = useI18n();
  const [date, setDate] = useState(() => new Date());
  const [mode, setMode] = useState("month");
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - first.getDay());
  const weekStart = new Date(date); weekStart.setDate(date.getDate() - date.getDay());
  const days = Array.from({ length: mode === "month" ? 42 : mode === "week" ? 7 : 1 }, (_, index) => {
    const day = new Date(mode === "month" ? start : mode === "week" ? weekStart : date);
    day.setDate(day.getDate() + index); return day;
  });
  const shift = (direction: number) => setDate((old) => {
    if (mode === "month") return new Date(old.getFullYear(), old.getMonth() + direction, 1);
    const next = new Date(old); next.setDate(old.getDate() + direction * (mode === "week" ? 7 : 1)); return next;
  });
  return <><div className="mb-5 flex flex-wrap items-center gap-2"><Button variant="outline" size="icon" aria-label={t("val.previous")} title={t("val.previous")} onClick={() => shift(-1)}><ChevronLeft /></Button><Button variant="outline" size="icon" aria-label={t("val.next")} title={t("val.next")} onClick={() => shift(1)}><ChevronRight /></Button><h2 className="min-w-0 font-display text-xl font-semibold capitalize">{date.toLocaleDateString(locale, { month: "long", year: "numeric", ...(mode !== "month" ? { day: "numeric" } : {}) })}</h2><Button variant="ghost" size="sm" onClick={() => setDate(new Date())}>{t("ops.today")}</Button><div className="flex flex-wrap gap-1 sm:ml-auto">{([["month", "ops.monthly"], ["week", "ops.weekly"], ["day", "val.daily"]] as const).map(([value, label]) => <Button key={value} variant={mode === value ? "soft" : "ghost"} size="sm" aria-pressed={mode === value} onClick={() => setMode(value)}>{t(label)}</Button>)}</div><AddButton label="val.newEvent" onClick={() => onNew(localDateInput(date))} /></div>
    <div className={cn("grid gap-px overflow-hidden rounded-md border border-border bg-border", mode === "day" ? "grid-cols-1" : "grid-cols-7")}>{days.map((day) => { const items = events.filter((e) => localDateInput(new Date(e.starts_at)) === localDateInput(day)); return <div key={localDateInput(day)} className={cn("min-w-0 bg-background p-1 sm:p-2", mode === "day" ? "min-h-64" : "h-36 overflow-y-auto sm:h-40")}><Button variant="ghost" className="h-8 w-full justify-start px-1" onClick={() => onNew(localDateInput(day))} aria-label={day.toLocaleDateString(locale)}><span className={cn("text-sm", day.getMonth() !== date.getMonth() && "text-muted-foreground/50")}>{day.getDate()}</span><span className="hidden text-xs text-muted-foreground sm:inline">{day.toLocaleDateString(locale, { weekday: "short" })}</span></Button>{items.map((e) => <Button key={e.id} variant="soft" size="sm" className="mt-1 h-auto w-full min-w-0 justify-start px-1 py-1 text-left" title={e.title} onClick={() => onSelect(e)}><span className="min-w-0 truncate text-xs">{mode === "day" ? `${new Date(e.starts_at).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" })} · ` : ""}{e.title}</span></Button>)}</div>; })}</div>
  </>;
}

function EventList({ events, onSelect }: { events: ValEvent[]; onSelect: (event: ValEvent) => void }) {
  const { t, locale } = useI18n();
  return events.length ? <div className="mt-5 divide-y divide-border">{events.map((event) => <div key={event.id} className="flex flex-wrap items-center gap-3 py-4"><div className="min-w-0 flex-1"><p className="break-words font-medium">{event.title}</p><p className="text-xs text-muted-foreground">{new Date(event.starts_at).toLocaleString(locale)} · {event.opponent ?? event.location ?? "—"}</p></div><Button variant="outline" size="sm" onClick={() => onSelect(event)}>{t("common.edit")}</Button></div>)}</div> : <EmptyState text={t("val.noRecords")} />;
}

function EventEditor({ event, date, type, onClose }: EditEvent & { onClose: () => void }) {
  const { t } = useI18n();
  const { data: players } = usePlayers();
  const [title, setTitle] = useState(event?.title ?? "");
  const [eventType, setEventType] = useState<EventType>(event?.event_type ?? type);
  const [start, setStart] = useState(event ? localDateTimeInput(event.starts_at) : `${date}T19:00`);
  const [end, setEnd] = useState(event?.ends_at ? localDateTimeInput(event.ends_at) : "");
  const [location, setLocation] = useState(event?.location ?? "");
  const [opponent, setOpponent] = useState(event?.opponent ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [participants, setParticipants] = useState<string[]>(event?.participant_ids ?? []);
  const save = useSave("valorant_events", onClose);
  const deletion = useDelete("valorant_events", onClose);
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return <DraftDialog title={t(event ? "common.edit" : "val.newEvent")} open onOpenChange={(o) => { if (!o && !save.isPending && !deletion.isPending) onClose(); }} saving={save.isPending || deletion.isPending} {...(event ? { onDelete: () => { if (confirm(t("val.confirmDeleteRecord"))) deletion.mutate(event.id); } } : {})} onSave={() => {
    if (!title.trim() || !start) return;
    if (end && new Date(end) <= new Date(start)) { toast.error(t("val.invalidEnd")); return; }
    save.mutate({ ...(event ? { id: event.id } : {}), values: { title: title.trim(), event_type: eventType, starts_at: new Date(start).toISOString(), ends_at: end ? new Date(end).toISOString() : null, timezone, location, opponent, description, participant_ids: participants } });
  }}>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="ops.title"><Input required value={title} onChange={(e) => setTitle(e.target.value)} /></Field><Choice label="ops.type" value={eventType} onChange={(v) => { const found = eventTypes.find((x) => x === v); if (found) setEventType(found); }} options={eventTypes.map((v) => ({ value: v, label: t(`event.${v}`) }))} /><Field label="ops.startTime"><Input required type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></Field><Field label="ops.endTime"><Input type="datetime-local" value={end} min={start} onChange={(e) => setEnd(e.target.value)} /></Field><Field label="ops.location"><Input value={location} onChange={(e) => setLocation(e.target.value)} /></Field><Field label="ops.opponent"><Input value={opponent} onChange={(e) => setOpponent(e.target.value)} /></Field><Field label="ops.timezone"><Input readOnly value={timezone} /></Field></div>
    <fieldset><legend className="mb-3 text-sm font-medium">{t("ops.participants")}</legend><div className="grid gap-3 sm:grid-cols-2">{players.map((p) => <label key={p.id} className="flex min-w-0 items-center gap-2 text-sm"><Checkbox checked={participants.includes(p.id)} onCheckedChange={(checked) => setParticipants((old) => checked === true ? [...old.filter((id) => id !== p.id), p.id] : old.filter((id) => id !== p.id))} /><span className="break-words">{p.nickname}</span></label>)}</div></fieldset>
    <Field label="ops.description"><Textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
  </DraftDialog>;
}
