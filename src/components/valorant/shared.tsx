import { useId, type ReactNode } from "react";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useI18n, type TranslationKey } from "@/i18n";
import { usePlayers } from "./data";

export const sections = ["overview", "players", "operations", "analysis", "visibility", "team", "settings"] as const;
export type ValorantSection = (typeof sections)[number];
export const playerSections = ["dashboard", "performance", "hub", "profile"] as const;
export type ValPlayerSection = (typeof playerSections)[number];

export const roles = ["duelist", "initiator", "controller", "sentinel", "flex"] as const;
export const categories = ["mechanics", "sense", "communication", "utility", "consistency", "competitiveness"] as const;

export function DraftDialog({ title, open, onOpenChange, children, onSave, saving = false, onDelete }: { title: string; open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode; onSave?: () => void; saving?: boolean; onDelete?: () => void }) {
  const { t } = useI18n();
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto">
      <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription className="sr-only">{title}</DialogDescription></DialogHeader>
      <form aria-busy={saving} onSubmit={(event) => { event.preventDefault(); if (!saving) onSave?.(); }} className="space-y-5">
        {children}
        <DialogFooter className="gap-2">{onDelete && <Button type="button" variant="ghost" className="sm:mr-auto" disabled={saving} onClick={onDelete}>{t("common.delete")}</Button>}<Button type="button" variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>{t("common.close")}</Button>{onSave && <Button type="submit" disabled={saving}>{saving && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}{t(saving ? "common.saving" : "common.save")}</Button>}</DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

export function Field({ label, children }: { label: TranslationKey; children: ReactNode }) {
  const { t } = useI18n();
  return <label className="flex min-w-0 flex-col gap-2 text-sm font-medium"><span>{t(label)}</span>{children}</label>;
}

export function Choice({ label, options, value, onChange, disabled = false }: { label: TranslationKey; options: readonly { value: string; label: string }[]; value?: string; onChange?: (value: string) => void; disabled?: boolean }) {
  const { t } = useI18n();
  const id = useId();
  return <div className="flex min-w-0 flex-col gap-2 text-sm font-medium">
    <label htmlFor={id}>{t(label)}</label>
    <Select {...(value !== undefined ? { value } : {})} {...(onChange ? { onValueChange: onChange } : {})} disabled={disabled}>
      <SelectTrigger id={id}><SelectValue placeholder={t("common.none")} /></SelectTrigger>
      <SelectContent>{options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}

export function PlayerChoice({ value, onChange, allowNone = false }: { value?: string; onChange?: (value: string) => void; allowNone?: boolean }) {
  const { t } = useI18n();
  const { data = [] } = usePlayers();
  return <Choice label="val.selectPlayer" value={value ?? (allowNone ? "none" : "")} {...(onChange ? { onChange } : {})} disabled={!onChange} options={[...(allowNone ? [{ value: "none", label: t("common.none") }] : []), ...data.map((p) => ({ value: p.id, label: p.nickname }))]} />;
}

export function Subviews({ items }: { items: readonly { id: string; label: TranslationKey; content: ReactNode }[] }) {
  const { t } = useI18n();
  return <Tabs defaultValue={items[0]?.id ?? ""}>
    <div className="mb-5 overflow-x-auto"><TabsList className="w-max">{items.map((item) => <TabsTrigger key={item.id} value={item.id}>{t(item.label)}</TabsTrigger>)}</TabsList></div>
    {items.map((item) => <TabsContent key={item.id} value={item.id}>{item.content}</TabsContent>)}
  </Tabs>;
}

export function Band({ title, children, action }: { title: TranslationKey; children: ReactNode; action?: ReactNode }) {
  const { t } = useI18n();
  return <section className="panel mb-5 min-w-0 p-5"><div className="mb-5 flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between"><h2 className="font-display text-xl font-semibold uppercase">{t(title)}</h2>{action}</div>{children}</section>;
}

export function AddButton({ label, onClick }: { label: TranslationKey; onClick: () => void }) {
  const { t } = useI18n();
  return <Button size="sm" onClick={onClick}><Plus />{t(label)}</Button>;
}