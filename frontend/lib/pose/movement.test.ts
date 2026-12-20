import { describe, expect, it } from "vitest";
import { updateAngleWindow, type MovementDirection, getWindowDirection } from "./movement";

describe("updateAngleWindow", () => {
  it.each([
    { angles: [], next: 160, size: 5, expected: [160] },
    { angles: [160, 158], next: 156, size: 5, expected: [160, 158, 156] },
    { angles: [160, 158, 156], next: 154, size: 3, expected: [158, 156, 154] },
    { angles: [100, 110, 120], next: 130, size: 2, expected: [120, 130] },
  ])("appends $next to $angles and keeps the latest $size readings", ({
    angles, next, size, expected,
  }) => {
    const original = [...angles];
    const updated = updateAngleWindow(angles, next, size);

    expect(updated).toEqual(expected);
    expect(updated).not.toBe(angles);
    expect(angles).toEqual(original);
  });

  it("detects the push-up reversal with a five-frame window", () => {
    const angles = [170, 150, 130, 110, 90, 110, 130, 150, 170];

    let angleWindow: number[] = [];
    const directions: MovementDirection[] = [];

    for (const angle of angles) {
      angleWindow = updateAngleWindow(angleWindow, angle, 5);
      const direction = getWindowDirection(angleWindow);
      directions.push(direction);
    }

    expect(directions).toEqual([
      "unknown",
      "decreasing",
      "decreasing",
      "decreasing",
      "decreasing",
      "decreasing", // Frame 6 rises, but the window still spans 150° to 110°.
      "stationary",
      "increasing",
      "increasing",
    ]);
  });
});
