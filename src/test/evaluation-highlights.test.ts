import { describe, expect, it } from "vitest";
import { evaluationHighlights, latestPlayerEvaluations } from "@/lib/evaluation-highlights";

describe("Evaluation highlights without AI", () => {
  it("uses the star legend for strengths, attention and expected scores", () => {
    const r = evaluationHighlights([1, 2, 2.9, 3, 3.9, 4, 5].map((score) => ({ id: String(score), label: "Category", score })));
    expect(r.strengths.map((m) => m.score)).toEqual([5, 4]);
    expect(r.attention.map((m) => m.score)).toEqual([1, 2, 2.9]);
    expect(r.expected.map((m) => m.score)).toEqual([3, 3.9]);
  });
  it("ignores missing or invalid scores and preserves coach comments", () => {
    const r = evaluationHighlights([null, undefined, 0, 6, NaN, 4].map((score, i) => ({ id: String(i), label: "Category", score, comment: "Coach comment" })));
    expect(r.unscored).toBe(5);
    expect(r.attention).toEqual([]);
    expect(r.strengths[0]?.comment).toBe("Coach comment");
  });
  it("selects latest evaluations separately for each player without mutating history", () => {
    const rows = [{ id: "old", player_id: "a", evaluated_at: "2026-01-01" }, { id: "b", player_id: "b", evaluated_at: "2026-02-01" }, { id: "new", player_id: "a", evaluated_at: "2026-03-01" }];
    expect(latestPlayerEvaluations(rows).map((r) => r.id)).toEqual(["new", "b"]);
    expect(rows).toHaveLength(3);
    expect(latestPlayerEvaluations([])).toEqual([]);
  });
});