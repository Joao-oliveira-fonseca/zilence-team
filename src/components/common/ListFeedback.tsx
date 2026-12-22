import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";

/** Feedback for already-filtered lists; never changes access or filtering rules. */
export function ListFeedback({ shown, total, filtered, onClear }: { shown: number; total: number; filtered: boolean; onClear: () => void }) {
  const { t } = useI18n();
  return <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
    <p role="status" className="text-xs text-muted-foreground">{t("list.count", { shown, total })}</p>
    {filtered && <Button type="button" variant="ghost" size="sm" onClick={onClear}>{t("list.clear")}</Button>}
  </div>;
}
