export type HighlightMetric = { id: string; label: string; score: number | null | undefined; comment?: string };

/** Use the existing star legend, ignoring missing/invalid scores rather than treating them as zero. */
export function evaluationHighlights(metrics: HighlightMetric[]) {
  const scored = metrics.filter((m): m is HighlightMetric & { score: number } =>
    typeof m.score === "number" && Number.isFinite(m.score) && m.score >= 1 && m.score <= 5);
  return {
    strengths: scored.filter((m) => m.score >= 4).sort((a, b) => b.score - a.score),
    attention: scored.filter((m) => m.score < 3).sort((a, b) => a.score - b.score),
    expected: scored.filter((m) => m.score >= 3 && m.score < 4),
    unscored: metrics.length - scored.length,
  };
}

/** Select one latest evaluation per player, independently of the list's current ordering. */
export function latestPlayerEvaluations<T extends { id: string; player_id: string; evaluated_at: string }>(rows: T[]): T[] {
  const latest = new Map<string, T>();
  for (const row of rows) {
    const previous = latest.get(row.player_id);
    if (!previous || row.evaluated_at > previous.evaluated_at || (row.evaluated_at === previous.evaluated_at && row.id > previous.id)) latest.set(row.player_id, row);
  }
  return [...latest.values()];
}