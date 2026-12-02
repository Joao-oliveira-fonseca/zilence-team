import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/common/Page";
import { useI18n, type TranslationKey } from "@/i18n";
import { cn } from "@/lib/utils";
import { AddButton, Choice, DraftDialog, Field, Subviews } from "./shared";

const activityLabels: TranslationKey[] = ["val.activity.internal", "event.scrim", "vodCat.other", "val.activity.individual", "val.activity.tactical", "val.activity.preparation", "event.team_meeting"];
const eventLabels: TranslationKey[] = ["event.scrim", "event.championship", "event.training", "event.team_meeting", "analysis.vodReview", "event.other"];

function ActivityForm({ training, selectedDate }: { training: boolean; selectedDate: string }) {
  const { t } = useI18n();
  return <><div className="grid gap-4 sm:grid-cols-2"><Field label="ops.title"><Input /></Field><Choice label="ops.type" options={(training ? activityLabels : eventLabels).map((label) => ({ value: label, label: t(label === "vodCat.other" ? "analysis.vodReview" : label) }))} /><Field label="ops.date"><Input type="date" defaultValue={selectedDate} /></Field><Field label="ops.location"><Input /></Field><Field label="ops.startTime"><Input type="time" /></Field><Field label="ops.endTime"><Input type="time" /></Field>{training && <Field label="ops.opponent"><Input /></Field>}<Field label="ops.timezone"><Input defaultValue="America/Sao_Paulo" /></Field></div><Choice label="ops.participants" options={[]} disabled /><Field label="ops.description"><Textarea /></Field><Field label="ops.observations"><Textarea /></Field></>;
}

function CalendarScreen() {
  const { t, locale } = useI18n();
  const [date, setDate] = useState(() => new Date());
  const [mode, setMode] = useState("month");
  const [eventDate, setEventDate] = useState<string | null>(null);
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const weekStart = new Date(date);
  weekStart.setDate(date.getDate() - date.getDay());
  const days = Array.from({ length: mode === "month" ? 42 : mode === "week" ? 7 : 1 }, (_, index) => {
    const day = new Date(mode === "month" ? start : mode === "week" ? weekStart : date);
    day.setDate(day.getDate() + index);
    return day;
  });
  const dateKey = (day: Date) => `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
  const shift = (direction: number) => setDate((old) => {
    if (mode === "month") return new Date(old.getFullYear(), old.getMonth() + direction, 1);
    const next = new Date(old); next.setDate(old.getDate() + direction * (mode === "week" ? 7 : 1)); return next;
  });
  return <><div className="mb-5 flex flex-wrap items-center gap-2"><Button variant="outline" size="icon" aria-label={t("val.previous")} title={t("val.previous")} onClick={() => shift(-1)}><ChevronLeft /></Button><Button variant="outline" size="icon" aria-label={t("val.next")} title={t("val.next")} onClick={() => shift(1)}><ChevronRight /></Button><h2 className="min-w-0 font-display text-xl font-semibold capitalize">{date.toLocaleDateString(locale, { month: "long", year: "numeric", ...(mode !== "month" ? { day: "numeric" } : {}) })}</h2><Button variant="ghost" size="sm" onClick={() => setDate(new Date())}>{t("ops.today")}</Button><div className="flex flex-wrap gap-1 sm:ml-auto">{([ ["month", "ops.monthly"], ["week", "ops.weekly"], ["day", "val.daily"] ] as const).map(([value, label]) => <Button key={value} variant={mode === value ? "soft" : "ghost"} size="sm" aria-pressed={mode === value} onClick={() => setMode(value)}>{t(label)}</Button>)}</div><AddButton label="val.newEvent" onClick={() => setEventDate(dateKey(date))} /></div>
    <div className={cn("grid gap-px overflow-hidden rounded-md border border-border bg-border", mode === "day" ? "grid-cols-1" : "grid-cols-7")}>{days.map((day) => <Button key={dateKey(day)} variant="ghost" className={cn("h-24 min-w-0 flex-col items-start justify-start rounded-none bg-background p-2 sm:h-28", mode === "day" && "h-64 sm:h-64")} onClick={() => setEventDate(dateKey(day))} aria-label={day.toLocaleDateString(locale)}><span className="hidden text-xs text-muted-foreground sm:inline">{day.toLocaleDateString(locale, { weekday: "short" })}</span><span className={cn("text-sm", day.getMonth() !== date.getMonth() && "text-muted-foreground/50")}>{day.getDate()}</span></Button>)}</div>
    <p className="mt-3 text-xs text-muted-foreground">{t("val.noRecords")}</p>
    <DraftDialog title={t("val.newEvent")} open={eventDate !== null} onOpenChange={(open) => { if (!open) setEventDate(null); }}><ActivityForm training={false} selectedDate={eventDate ?? ""} /></DraftDialog>
  </>;
}

export function OperationsScreens() {
  const { t } = useI18n();
  const [training, setTraining] = useState(false);
  return <><Subviews items={[
    { id: "calendar", label: "val.calendar", content: <CalendarScreen /> },
    { id: "training", label: "val.training", content: <><AddButton label="val.addTraining" onClick={() => setTraining(true)} /><EmptyState text={t("val.noRecords")} /></> },
    { id: "scrims", label: "ops.scrims", content: <><AddButton label="ops.addScrim" onClick={() => setTraining(true)} /><EmptyState text={t("val.noRecords")} /></> },
  ]} /><DraftDialog title={t("val.addTraining")} open={training} onOpenChange={setTraining}><ActivityForm training selectedDate="" /></DraftDialog></>;
}