import { z } from "zod";

const pointSchema = z.object({ x: z.number().finite(), y: z.number().finite() });
export const tokenSchema = pointSchema.extend({
  id: z.string(),
  kind: z.enum(["ally", "enemy", "ward", "control", "zone", "dragon", "baron", "herald", "smoke", "molly", "flash", "wall", "spike", "agent", "text"]),
  label: z.string(), image: z.string().optional(), side: z.enum(["ally", "enemy"]).optional(),
});
export const strokeSchema = z.object({ id: z.string(), color: z.string(), points: z.array(pointSchema), arrow: z.boolean().optional() });
export const boardSchema = z.object({ mapId: z.string(), tokens: z.array(tokenSchema), strokes: z.array(strokeSchema) });
export type BoardDocument = z.infer<typeof boardSchema>;
export type Token = z.infer<typeof tokenSchema>;
export type Stroke = z.infer<typeof strokeSchema>;
export const emptyBoard = (mapId = "ascent"): BoardDocument => ({ mapId, tokens: [], strokes: [] });
export function readBoard(value: unknown, mapId: string): BoardDocument {
  const parsed = boardSchema.safeParse(value && typeof value === "object" && !Array.isArray(value) ? { ...value, mapId } : value);
  if (!parsed.success) throw new Error("invalid_board_document");
  return { ...parsed.data, mapId };
}
