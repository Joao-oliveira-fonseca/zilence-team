import { useI18n } from "@/i18n";
import { evaluationHighlights, type HighlightMetric } from "@/lib/evaluation-highlights";

export function EvaluationHighlights({ name, date, metrics }: { name: string; date: string; metrics: HighlightMetric[] }) {
  const { t, locale } = useI18n();
  const result = evaluationHighlights(metrics);
  const list = (items: HighlightMetric[], empty: string) => items.length ? <ul className="mt-2 space-y-2">{items.map((m) => <li key={m.id} className="min-w-0 text-sm"><p className="break-words font-medium">{m.label} · {m.score?.toFixed(1)}/5</p>{m.comment?.trim() && <p className="mt-1 whitespace-pre-wrap break-words text-xs text-muted-foreground">{m.comment}</p>}</li>)}</ul> : <p className="mt-2 text-xs text-muted-foreground">{empty}</p>;
  return <details className="rounded-md border border-border bg-surface">
    <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-primary">{t("highlights.title", { name })}</summary>
    <div className="space-y-3 border-t border-border p-4">
      <p className="text-xs text-muted-foreground">{t("highlights.source", { date: new Date(date).toLocaleDateString(locale) })}</p>
      <p className="text-xs leading-relaxed text-muted-foreground">{t("highlights.rule")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="min-w-0"><h3 className="text-sm font-semibold">{t("highlights.strengths")}</h3>{list(result.strengths, t("highlights.noStrengths"))}</section>
        <section className="min-w-0"><h3 className="text-sm font-semibold">{t("highlights.attention")}</h3>{list(result.attention, t("highlights.noAttention"))}</section>
      </div>
      {result.expected.length > 0 && <p className="break-words text-xs text-muted-foreground">{t("highlights.expected", { names: result.expected.map((m) => `${m.label} (${m.score?.toFixed(1)}/5)`).join(", ") })}</p>}
      {result.unscored > 0 && <p className="text-xs text-muted-foreground">{t("highlights.unscored", { count: result.unscored })}</p>}
    </div>
  </details>;
}