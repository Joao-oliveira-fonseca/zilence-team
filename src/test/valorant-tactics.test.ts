import { describe, expect, it } from "vitest";
import { emptyBoard, readBoard, type BoardDocument } from "@/components/tactics/board-model";

describe("Saved VALORANT tactics", () => {
  it("preserves agent positions, drawn arrows and selected map when reopened", () => {
    const board: BoardDocument = {
      mapId: "haven",
      tokens: [{ id: "agent-1", kind: "agent", label: "Jett", x: 250, y: 700, side: "ally", image: "/assets/valorant/jett.png" }],
      strokes: [{ id: "arrow-1", color: "#FF781F", arrow: true, points: [{ x: 250, y: 700 }, { x: 500, y: 250 }] }],
    };
    expect(readBoard(JSON.parse(JSON.stringify(board)), "haven")).toEqual(board);
  });
  it("reads the empty stored document using the selected map", () => {
    expect(readBoard({ tokens: [], strokes: [] }, "ascent")).toEqual(emptyBoard("ascent"));
  });
  it("does not silently erase a malformed stored strategy", () => {
    expect(() => readBoard({ tokens: "invalid", strokes: [] }, "haven")).toThrow("invalid_board_document");
  });
});
