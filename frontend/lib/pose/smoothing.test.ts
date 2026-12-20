import { describe, expect, it } from "vitest";
import { smoothAngle } from "./smoothing";

describe("smoothAngle", () => {
  it("starts at the measured angle and stays there during a hold", () => {
    let previous: number | null = null;
    for (const raw of [100, 100, 100]) {
      previous = smoothAngle(raw, previous, 0.3);
      expect(previous).toBeCloseTo(100);
    }
  });

  it("uses the previous smoothed value across frames", () => {
    const first = smoothAngle(100, null, 0.3);
    const second = smoothAngle(120, first, 0.3);
    expect(second).toBeCloseTo(106);
    expect(smoothAngle(120, second, 0.3)).toBeCloseTo(110.2);
  });

  it("blends a decreasing angle and respects both alpha limits", () => {
    expect(smoothAngle(80, 100, 0.5)).toBeCloseTo(90);
    expect(smoothAngle(140, 100, 1)).toBe(140);
    expect(smoothAngle(140, 100, 0)).toBe(100);
  });
});
