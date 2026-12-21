import { describe, expect, it } from "vitest";
import { markRecentFramesIdle, type LandmarkFrame } from "./landmark-session";

describe("markRecentFramesIdle", () => {
  it("labels the whole confirmed idle interval without changing earlier frames", () => {
    const frames: LandmarkFrame[] = [
      { timestampMs: 0, label: "pushup", landmarks: [] },
      { timestampMs: 5_000, label: "pushup", landmarks: [] },
      { timestampMs: 10_000, label: null, landmarks: [] },
      { timestampMs: 15_000, label: null, landmarks: [] },
    ];

    const updated = markRecentFramesIdle(frames, 15_000, 10_000);

    expect(updated.map((frame) => frame.label)).toEqual([
      "pushup",
      "idle",
      "idle",
      "idle",
    ]);
    expect(frames.map((frame) => frame.label)).toEqual([
      "pushup",
      "pushup",
      null,
      null,
    ]);
  });
});
