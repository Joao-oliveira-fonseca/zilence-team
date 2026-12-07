import { Star } from "lucide-react";
import { useI18n } from "@/i18n";
import type { TranslationKey } from "@/i18n/pt";

export function StarLegend() {
  const { t } = useI18n();
  return (
    <div className="rounded-md border border-border bg-surface p-3">
      <p className="eyebrow mb-2">{t("stars.title")}</p>
      <ul className="grid gap-1.5 text-xs sm:grid-cols-5">
        {[1, 2, 3, 4, 5].map((n) => (
          <li key={n} className="flex gap-1.5 sm:flex-col">
            <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-primary">{n}<Star className="size-3 fill-primary" /></span>
            <span className="text-muted-foreground">{t(`stars.${n}` as TranslationKey)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
